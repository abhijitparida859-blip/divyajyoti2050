// PART-1: types + trilingual Rekha shastra (Samudrika-tilaka, Garuda Purana Adhyaya 63-65, Brihat Samhita, K.C. Sen)
export type PalmLang = 'or' | 'hi' | 'en';
export type RekhaKey = 'ayu' | 'buddhi' | 'hridaya' | 'bhagya' | 'surya' | 'vivaha' | 'swasthya';
export type ParvatKey = 'guru' | 'shani' | 'surya' | 'budha' | 'mangalPos' | 'mangalNeg' | 'chandra' | 'shukra' | 'ketuRahu';
export type HastaType = 'vayu' | 'agni' | 'jala' | 'prithvi' | 'akasha';
export type AnguliTip = 'pointed' | 'conic' | 'square' | 'spatulate' | 'mixed';

export interface RekhaObs {
  visible: 'clear' | 'faint' | 'broken' | 'absent';
  length: 'long' | 'medium' | 'short';
  depth: 'deep' | 'medium' | 'shallow';
  marks: string[];
  conf: number;
}

export interface ParvatObs {
  level: 'raised' | 'normal' | 'flat' | 'depressed';
  marks: string[];
}

export interface ShastraVerdict {
  key: string;
  title: string;
  lakshana: string;
  phala: string;
  source: string;
  upay: string;
  shloka?: string;
  graha?: string;
  kalaChakra?: string;
  mantra?: string;
}

const T = (lang: PalmLang, or: string, hi: string, en: string) =>
  lang === 'or' ? or : lang === 'hi' ? hi : en;

export const REKHA_TITLES: Record<RekhaKey, Record<PalmLang, string>> = {
  ayu: {
    or: 'ଆୟୁ ରେଖା (ଶୁକ୍ର ପର୍ବତକୁ ଘେରି ଥିବା)',
    hi: 'आयु रेखा (शुक्र पर्वत को घेरने वाली)',
    en: 'Life Line (around Venus mount)',
  },
  buddhi: {
    or: 'ବୁଦ୍ଧି ରେଖା (ଶୀର୍ଷ ରେଖା)',
    hi: 'बुद्धि रेखा (शीर्ष रेखा)',
    en: 'Head Line',
  },
  hridaya: {
    or: 'ହୃଦୟ ରେଖା (ବୁଧଠୁ ଗୁରୁ ପର୍ଯ୍ୟନ୍ତ)',
    hi: 'हृदय रेखा (बुध से गुरु तक)',
    en: 'Heart Line (Mercury to Jupiter)',
  },
  bhagya: {
    or: 'ଭାଗ୍ୟ ରେଖା (ମଣିବନ୍ଧରୁ ଶନି)',
    hi: 'भाग्य रेखा (मणिबंध से शनि)',
    en: 'Fate Line (bracelet to Saturn)',
  },
  surya: {
    or: 'ସୂର୍ଯ୍ୟ ରେଖା (ଯଶ ଓ ପୁଣ୍ୟ ରେଖା)',
    hi: 'सूर्य रेखा (यश व पुण्य रेखा)',
    en: 'Sun Line (fame line)',
  },
  vivaha: {
    or: 'ବିବାହ ରେଖା (ବୁଧ ପର୍ବତ)',
    hi: 'विवाह रेखा (बुध पर्वत)',
    en: 'Marriage Lines (Mercury mount)',
  },
  swasthya: {
    or: 'ସ୍ୱାସ୍ଥ୍ୟ ରେଖା (ବୁଧ-ଜୀବନ ସୂତ୍ର)',
    hi: 'स्वास्थ्य रेखा (बुध-जीवन सूत्र)',
    en: 'Health Line',
  },
};

export const REKHA_SHLOKA: Record<RekhaKey, Record<PalmLang, string>> = {
  ayu: {
    or: '“ଅଙ୍ଗୁଷ୍ଠମୂଳତୋ ଯାତା ରେଖା ପିତୃଇତି ସ୍ମୃତା । ଅଛିନ୍ନା ଦୀର୍ଘରୂପା ଚ ଶତାୟୁଃ ପୁରୁଷୋ ଭବେତ୍ ॥” (ଗରୁଡ଼ ପୁରାଣ ୬୫)',
    hi: '“अंगुष्ठमूलतो याता रेखा पितृइति स्मृता । अच्छिन्ना दीर्घरूपा च शतायुः पुरुषो भवेत् ॥” (गरुड़ पुराण ६५)',
    en: '“Angushthamulato yata rekha pitriti smrita, acchinna dirgharupa cha shatayuh purusho bhavet.” (Garuda Purana 65)',
  },
  buddhi: {
    or: '“ମଧ୍ୟରେଖା ତୁ ବିଜ୍ଞେୟା ମେଧା-ପ୍ରଜ୍ଞା-ପ୍ରକାଶିନୀ । ଗମ୍ଭୀରା ସରଳା ଚୈବ ଶାସ୍ତ୍ରଜ୍ଞାନଂ ପ୍ରୟଚ୍ଛତି ॥” (ସାମୁଦ୍ରିକ ତିଳକ)',
    hi: '“मध्यरेखा तु विज्ञेया मेधा-प्रज्ञा-प्रकाशिनी । गंभीरा सरला चैव शास्त्रज्ञानं प्रयच्छति ॥” (सामुद्रिक तिलक)',
    en: '“Madhyarekha tu vijneya medha-prajna-prakashini, gambhira sarala chaiva shastrajnanam prayacchati.” (Samudrika Tilaka)',
  },
  hridaya: {
    or: '“କନିଷ୍ଠାମୂଳତୋ ଗତ୍ୱା ତର୍ଜନୀଂ ପ୍ରତି ଗାମିନୀ । ସ୍ନେହ-ଭକ୍ତି-ସଦାଚାର-ସୌଭାଗ୍ୟଂ ବର୍ଦ୍ଧୟେତ୍ ସଦା ॥” (ସାମୁଦ୍ରିକ ରହସ୍ୟ)',
    hi: '“कनिष्ठामूलतो गत्वा तर्जनीं प्रति गामिनी । स्नेह-भक्ति-सदाचार-सौभाग्यं वर्धयेत् सदा ॥” (सामुद्रिक रहस्य)',
    en: '“Kanishthamulato gatva tarjanim prati gamini, sneha-bhakti-sadachara-saubhagyam vardhayet sada.” (Samudrika Rahasya)',
  },
  bhagya: {
    or: '“ମଣିବନ୍ଧ-ସମୁତ୍ପନ୍ନା ମଧ୍ୟମାନ୍ତ-ନିବାସିନୀ । ଊର୍ଦ୍ଧ୍ୱରେଖା ଧନୈଶ୍ୱର୍ଯ୍ୟଂ ରାଜଯୋଗଂ ପ୍ରୟଚ୍ଛତି ॥” (ଗରୁଡ଼ ପୁରାଣ ୬୪)',
    hi: '“मणिबन्ध-समुत्पन्ना मध्यमान्त-निवासिनी । ऊर्ध्वरेखा धनैश्वर्यं राजयोगं प्रयच्छति ॥” (गरुड़ पुराण ६४)',
    en: '“Manibandha-samutpanna madhyamanta-nivasini, urdhvarekha dhanaishvaryam rajayogam prayacchati.” (Garuda Purana 64)',
  },
  surya: {
    or: '“ଅନାମିକାମୂଳଗତା ଭାସ୍ୱତୀ ପୁଣ୍ୟରେଖିକା । ତେଜୋ-ଯଶଃ-ପ୍ରତିଷ୍ଠାଞ୍ଚ ରାଜସମ୍ମାନ-ଦାୟିନୀ ॥” (ସାମୁଦ୍ରିକ ତିଳକ)',
    hi: '“अनामिकामूलगता भास्वती पुण्यरेखिका । तेजो-यशः-प्रतिष्ठाञ्च राजसम्मान-दायिनी ॥” (सामुद्रिक तिलक)',
    en: '“Anamikamulagata bhasvati punyarekhika, tejo-yashah-pratishthancha rajasammana-dayini.” (Samudrika Tilaka)',
  },
  vivaha: {
    or: '“ବୁଧକ୍ଷେତ୍ରେ ସ୍ଥିତା ରେଖା ଦାମ୍ପତ୍ୟ-ପ୍ରୀତି-ସୂଚିକା । ପ୍ରସନ୍ନା ସରଳା ଚୈବ ଗୃହସ୍ଥ-ସୁଖ-ବର୍ଦ୍ଧିନୀ ॥” (ହସ୍ତସଞ୍ଜୀବନୀ)',
    hi: '“बुधक्षेत्रे स्थिता रेखा दाम्पत्य-प्रीति-सूचिका । प्रसन्ना सरला चैव गृहस्थ-सुख-वर्धिनी ॥” (हस्तसंजीवनी)',
    en: '“Budhakshetre sthita rekha dampatya-priti-suchika, prasanna sarala chaiva grihastha-sukha-vardhini.” (Hastasanjivani)',
  },
  swasthya: {
    or: '“ବୁଧ-ଜୀବନ-ସଂଯୋଗେ ସ୍ୱାସ୍ଥ୍ୟ-ରେଖା ପ୍ରକୀର୍ତ୍ତିତା । ଅଦୃଶ୍ୟା ପରମା ଶ୍ରେଷ୍ଠା ଦୃଶ୍ୟା ଚେତ୍ ସମାନ-ଗତିଃ ॥” (ସାମୁଦ୍ରିକ ଶାସ୍ତ୍ର)',
    hi: '“बुध-जीवन-संयोगे स्वास्थ्य-रेखा प्रकीर्तिता । अदृश्या परमा श्रेष्ठा दृश्या चेत् समान-गतिः ॥” (सामुद्रिक शास्त्र)',
    en: '“Budha-jivana-samyoge swasthya-rekha prakirtita, adrishya parama shreshtha drishya chet samana-gatih.” (Samudrika Shastra)',
  },
};

export const REKHA_GRAHA: Record<RekhaKey, Record<PalmLang, string>> = {
  ayu: { or: 'ଶୁକ୍ର ଓ ମଙ୍ଗଳ (ପ୍ରାଣଶକ୍ତି)', hi: 'शुक्र एवं मंगल (प्राणशक्ति)', en: 'Venus & Mars (Vitality)' },
  buddhi: { or: 'ବୁଧ ଓ ଚନ୍ଦ୍ର (ମେଧା-ମନ)', hi: 'बुध एवं चन्द्र (मेधा-मन)', en: 'Mercury & Moon (Intellect)' },
  hridaya: { or: 'ଗୁରୁ ଓ ଶୁକ୍ର (ଭାବ-ଭକ୍ତି)', hi: 'गुरु एवं शुक्र (भाव-भक्ति)', en: 'Jupiter & Venus (Devotion & Love)' },
  bhagya: { or: 'ଶନି ଦେବ (କର୍ମ-ଭାଗ୍ୟ)', hi: 'शनि देव (कर्म-भाग्य)', en: 'Saturn (Karma & Destiny)' },
  surya: { or: 'ସୂର୍ଯ୍ୟ ନାରାୟଣ (ଯଶ-ତେଜ)', hi: 'सूर्य नारायण (यश-तेज)', en: 'Sun (Fame & Authority)' },
  vivaha: { or: 'ବୁଧ ଓ ଶୁକ୍ର (ଦାମ୍ପତ୍ୟ)', hi: 'बुध एवं शुक्र (दाम्पत्य)', en: 'Mercury & Venus (Union)' },
  swasthya: { or: 'ବୁଧ (ତ୍ରିଦୋଷ ସନ୍ତୁଳନ)', hi: 'बुध (त्रिदोष संतुलन)', en: 'Mercury (Metabolic Balance)' },
};

export const REKHA_MANTRA: Record<RekhaKey, Record<PalmLang, string>> = {
  ayu: {
    or: '“ଓଁ ତ୍ର୍ୟମ୍ବକଂ ଯଜାମହେ ସୁଗନ୍ଧିଂ ପୁଷ୍ଟିବର୍ଦ୍ଧନମ୍...” (ମହାମୃତ୍ୟୁଞ୍ଜୟ ମନ୍ତ୍ର • ୧୦୮ ଜପ)',
    hi: '“ॐ त्र्यम्बकं यजामहे सुगन्धिं पुष्टिवर्धनम्...” (महामृत्युंजय मंत्र • १०८ जप)',
    en: '“Om Tryambakam Yajamahe Sugandhim Pushtivardhanam...” (Mahamrityunjaya Mantra • 108x)',
  },
  buddhi: {
    or: '“ଓଁ ଐଂ ହ୍ରୀଂ ସରସ୍ୱତ୍ୟୈ ନମଃ” ଓ ଗାୟତ୍ରୀ ମନ୍ତ୍ର (ବ୍ରାହ୍ମ ମୁହୂର୍ତ୍ତ)',
    hi: '“ॐ ऐं ह्रीं सरस्वत्यै नमः” एवं गायत्री मंत्र (ब्राह्म मुहूर्त)',
    en: '“Om Aim Hreem Saraswatyai Namah” & Gayatri Mantra at dawn',
  },
  hridaya: {
    or: '“ଓଁ ଶ୍ରୀଂ ହ୍ରୀଂ କ୍ଲୀଂ ମହାଲକ୍ଷ୍ମ୍ୟୈ ନମଃ” ଓ ଶିବ-ପାର୍ବତୀ ଆରାଧନା',
    hi: '“ॐ श्रीं ह्रीं क्लीं महालक्ष्म्यै नमः” एवं शिव-पार्वती आराधना',
    en: '“Om Shreem Hreem Kleem Mahalakshmyai Namah”',
  },
  bhagya: {
    or: '“ଓଁ ପ୍ରାଂ ପ୍ରୀଂ ପ୍ରୌଂ ସଃ ଶନୈଶ୍ଚରାୟ ନମଃ” (ଶନିବାର ସନ୍ଧ୍ୟା ଦୀପଦାନ)',
    hi: '“ॐ प्रां प्रीं प्रौं सः शनैश्चराय नमः” (शनिवार संध्या दीपदान)',
    en: '“Om Pram Preem Proum Sah Shanaishcharaya Namah”',
  },
  surya: {
    or: '“ଓଁ ଘୃଣିଃ ସୂର୍ଯ୍ୟାୟ ଆଦିତ୍ୟାୟ ନମଃ” (ପ୍ରଭାତ ତମ୍ବା ପାତ୍ର ଜଳ ଅର୍ଘ୍ୟ)',
    hi: '“ॐ घृणिः सूर्याय आदित्याय नमः” (प्रातः ताम्र पात्र अर्घ्य)',
    en: '“Om Ghrinih Suryaya Adityaya Namah” (Morning Copper Arghya)',
  },
  vivaha: {
    or: '“ଓଁ ଉମା-ମହେଶ୍ୱରାଭ୍ୟାଂ ନମଃ” ଓ ଗୁରୁବାର ବିଷ୍ଣୁ ସହସ୍ରନାମ ପାଠ',
    hi: '“ॐ उमा-महेश्वराभ्यां नमः” एवं गुरुवार विष्णु सहस्रनाम पाठ',
    en: '“Om Uma-Maheshwarabhyam Namah” & Vishnu Sahasranama',
  },
  swasthya: {
    or: '“ଓଁ ନମୋ ଭଗବତେ ବାସୁଦେବାୟ ଧନ୍ୱନ୍ତରୟେ ଅମୃତକଳଶହସ୍ତାୟ ନମଃ”',
    hi: '“ॐ नमो भगवते वासुदेवाय धन्वन्तरये अमृतकलशहस्ताय नमः”',
    en: '“Om Namo Bhagavate Vasudevaya Dhanvantaraye Namah”',
  },
};

const REKHA_UPAY: Record<RekhaKey, Record<PalmLang, string>> = {
  ayu: {
    or: 'ପ୍ରତିଦିନ ପ୍ରାଣାୟାମ, ସୂର୍ଯ୍ୟ ନମସ୍କାର, ହନୁମାନ ଚାଳିସା ପାଠ ଓ ମଙ୍ଗଳବାର ଗୁଡ଼-ବୁଟ ଦାନ କରନ୍ତୁ।',
    hi: 'प्रतिदिन प्राणायाम, सूर्य नमस्कार, हनुमान चालीसा पाठ व मंगलवार गुड़-चना दान करें।',
    en: 'Daily Pranayama, Surya Namaskar, Hanuman Chalisa & Tuesday jaggery donation.',
  },
  buddhi: {
    or: 'ବ୍ରାହ୍ମ ମୁହୂର୍ତ୍ତରେ ୧୦୮ ଗାୟତ୍ରୀ ଜପ, ତୁଳସୀ ସେବନ ଓ ବୁଧବାର ସବୁଜ ମୁଗ ଦାନ।',
    hi: 'ब्राह्म मुहूर्त में १०८ गायत्री जप, तुलसी सेवन व बुधवार हरी मूंग दान।',
    en: 'Gayatri 108 at Brahma-muhurta, Tulsi leaf intake & green gram charity on Wednesday.',
  },
  hridaya: {
    or: 'ଶୁକ୍ରବାର ମହାଲକ୍ଷ୍ମୀ ପୂଜା, ଧଳା ପୁଷ୍ପ ଅର୍ପଣ ଓ ମାତୃ-ସମ୍ମାନ କରନ୍ତୁ।',
    hi: 'शुक्रवार महालक्ष्मी पूजा, श्वेत पुष्प अर्पण व मातृ-सम्मान करें।',
    en: 'Friday Lakshmi mantra, white flower offering & emotional equanimity.',
  },
  bhagya: {
    or: 'ଶନିବାର ଅଶ୍ୱତ୍ଥ ମୂଳେ ରାଶି ତେଲ ଦୀପ ଦାନ, ଶ୍ରମିକ ସେବା ଓ ନୀଳାଚଳ ମହାପ୍ରଭୁଙ୍କ ସ୍ମରଣ।',
    hi: 'शनिवार पीपल के नीचे तिल तेल दीप दान, श्रमिक सेवा व नीलाचल महाप्रभु स्मरण।',
    en: 'Saturday sesame oil lamp under Peepal tree, selfless service & disciplined karma.',
  },
  surya: {
    or: 'ପ୍ରଭାତରେ ଆଦିତ୍ୟ ହୃଦୟ ସ୍ତୋତ୍ର ପାଠ, ତମ୍ବା ପାତ୍ରରେ ସୂର୍ଯ୍ୟଙ୍କୁ ଜଳ ଅର୍ଘ୍ୟ ଓ ପିତୃ ସେବା।',
    hi: 'प्रातः आदित्य हृदय स्तोत्र पाठ, ताम्र पात्र से सूर्य अर्घ्य व पितृ सेवा।',
    en: 'Aditya Hridaya Stotra at sunrise, copper water arghya & honoring elders.',
  },
  vivaha: {
    or: 'ସୋମବାର ଗୌରୀ-ଶଙ୍କର ମିଳିତ ପୂଜା, ଶୁକ୍ରବାର ଦହି-ଖୀରି ଭୋଗ ଓ ମଧୁର ବାଣୀ ଅଭ୍ୟାସ।',
    hi: 'सोमवार गौरी-शंकर संयुक्त पूजा, शुक्रवार खीर भोग व मधुर वाणी का अभ्यास।',
    en: 'Monday Gauri-Shankar puja, Friday kheer offering & harmonious communication.',
  },
  swasthya: {
    or: 'ସାତ୍ତ୍ୱିକ ଆହାର, ତ୍ରିଫଳା/ତୁଳସୀ ଜଳ ସେବନ, ରାତ୍ରି ଜାଗରଣ ବର୍ଜନ ଓ ବୈଦ୍ୟ ପରାମର୍ଶ।',
    hi: 'सात्त्विक आहार, त्रिफला/तुलसी जल सेवन, रात्रि जागरण त्याग व वैद्य परामर्श।',
    en: 'Sattvic diet, Triphala/Tulsi water, timely sleep routine & physician advice.',
  },
};

const REKHA_SRC: Record<RekhaKey, string> = {
  ayu: 'Garuda Purana (Adhyaya 65) / Samudrika Tilaka',
  buddhi: 'Samudrika Tilaka (Madhya-Rekha) / K.C. Sen; Benham',
  hridaya: 'Samudrika Lakshana Grantha (Uttara-Rekha)',
  bhagya: 'Garuda Purana (Adhyaya 64) / Hasta-Samudrika',
  surya: 'Samudrika Tilaka (Punya & Yash Vichara)',
  vivaha: 'Samudrika Vivaha-Lakshana / Hastasanjivani',
  swasthya: 'Samudrika Shastra / K.C. Sen Health-Line Ch.',
};

// Specific domain significance per Rekha so each of the 7 lines gets rich, authentic, individualized Shastra predictions
const REKHA_DOMAIN_GOOD: Record<RekhaKey, Record<PalmLang, string>> = {
  ayu: {
    or: 'ପୂର୍ଣ୍ଣ ଆୟୁଷ, ଉତ୍ତମ ରୋଗ-ପ୍ରତିରୋଧକ ଶକ୍ତି, ପିତୃ-କୃପା ଏବଂ ପରିବାରରେ ସୁଖ-ସମୃଦ୍ଧିର ପ୍ରବଳ ଯୋଗ। ',
    hi: 'पूर्ण आयुष्य, उत्तम रोग-प्रतिरोधक शक्ति, पितृ-कृपा तथा परिवार में सुख-समृद्धि का प्रबल योग। ',
    en: 'Strong vitality, robust immunity, ancestral grace, and enduring family prosperity. ',
  },
  buddhi: {
    or: 'ତୀକ୍ଷ୍ଣ ମେଧା, ଗଭୀର ସ୍ମରଣ ଶକ୍ତି, ଦୂରଦୃଷ୍ଟି ଓ ଶାସ୍ତ୍ର-ବିଜ୍ଞାନ-ପ୍ରଶାସନରେ ଉଚ୍ଚ ସଫଳତା ଯୋଗ। ',
    hi: 'तीक्ष्ण मेधा, गहरी स्मरण शक्ति, दूरदृष्टि तथा शास्त्र-विज्ञान-प्रशासन में उच्च सफलता योग। ',
    en: 'Sharp analytical intellect, deep memory, foresight, and mastery in science or administration. ',
  },
  hridaya: {
    or: 'ନିର୍ମଳ ଚିତ୍ତ, ଉଦାର ହୃଦୟ, ଈଶ୍ୱର-ଭକ୍ତି, ନିଃସ୍ୱାର୍ଥ ପ୍ରେମ ଓ ସ୍ଥାୟୀ ମାନସିକ ଶାନ୍ତିର ଶୁଭ ସଙ୍କେତ। ',
    hi: 'निर्मल चित्त, उदार हृदय, ईश्वर-भक्ति, निःस्वार्थ प्रेम तथा स्थायी मानसिक शांति का शुभ संकेत। ',
    en: 'Pure devotion, emotional nobility, compassionate heart, and lasting inner peace. ',
  },
  bhagya: {
    or: 'ସ୍ୱ-ପରାକ୍ରମରୁ ଧନ-ଧାନ୍ୟ, ଭୂମି-ବାହନ ସୁଖ, ଉଚ୍ଚ ପଦବୀ ଓ ୨୮-୩୫ ବର୍ଷ ପରେ ବିଶେଷ ଭାଗ୍ୟୋଦୟ ଯୋଗ। ',
    hi: 'स्व-पराक्रम से धन-धान्य, भूमि-वाहन सुख, उच्च पद तथा २८-३५ वर्ष बाद विशेष भाग्योदय योग। ',
    en: 'Self-made wealth, career elevation, property gains, and strong destiny rise after age 28–35. ',
  },
  surya: {
    or: 'ସମାଜରେ ଅକ୍ଷୟ କୀର୍ତ୍ତି, ରାଜ-ସମ୍ମାନ, କଳା-ସାହିତ୍ୟ ବା ନେତୃତ୍ୱରେ ତେଜସ୍ୱୀ ପ୍ରତିଷ୍ଠା ପ୍ରାପ୍ତି। ',
    hi: 'समाज में अक्षय कीर्ति, राज-सम्मान, कला-साहित्य या नेतृत्व में तेजस्वी प्रतिष्ठा प्राप्ति। ',
    en: 'Public renown, state honor, creative brilliance, and respected authority in society. ',
  },
  vivaha: {
    or: 'ସୁଯୋଗ୍ୟ ଜୀବନସାଥୀ, ମଧୁର ଦାମ୍ପତ୍ୟ ସମନ୍ୱୟ ଓ ଗୃହସ୍ଥ ଜୀବନରେ ଲକ୍ଷ୍ମୀ-ନାରାୟଣ କୃପା। ',
    hi: 'सुयोग्य जीवनसाथी, मधुर दाम्पत्य समन्वय तथा गृहस्थ जीवन में लक्ष्मी-नारायण कृपा। ',
    en: 'Devoted life partner, harmonious marital bond, and auspicious domestic prosperity. ',
  },
  swasthya: {
    or: 'ସୁଦୃଢ଼ ପାଚନ ଓ ସ୍ନାୟୁ ତନ୍ତ୍ର, ସନ୍ତୁଳିତ ତ୍ରିଦୋଷ (ବାତ-ପିତ୍ତ-କଫ) ଓ ନିରୋଗ କର୍ମଶୀଳତା। ',
    hi: 'सुदृढ़ पाचन व स्नायु तंत्र, संतुलित त्रिदोष (वात-पित्त-कफ) तथा निरोग कर्मशीलता। ',
    en: 'Balanced digestion and nervous system, harmonious Tridosha, and energetic stamina. ',
  },
};

export function judgeRekha(key: RekhaKey, o: RekhaObs, lang: PalmLang): ShastraVerdict {
  const title = REKHA_TITLES[key][lang];
  const upay = REKHA_UPAY[key][lang];
  const shloka = REKHA_SHLOKA[key][lang];
  const graha = REKHA_GRAHA[key][lang];
  const mantra = REKHA_MANTRA[key][lang];

  const kalaChakra =
    o.length === 'long'
      ? T(lang, 'ପୂର୍ଣ୍ଣ କାଳଚକ୍ର (୨୧–୭୫+ ବର୍ଷ ସକ୍ରିୟ)', 'पूर्ण कालचक्र (२१–७५+ वर्ष सक्रिय)', 'Full Life Span (Active 21–75+ yrs)')
      : o.length === 'medium'
      ? T(lang, 'ମଧ୍ୟମ କାଳଚକ୍ର (୨୪–୫୬ ବର୍ଷ ମୁଖ୍ୟ ପ୍ରଭାବ)', 'मध्यम कालचक्र (२४–५६ वर्ष मुख्य प्रभाव)', 'Mid Span (Peak 24–56 yrs)')
      : T(lang, 'ସଂକ୍ଷିପ୍ତ କାଳଚକ୍ର (୨୫–୪୨ ବର୍ଷ କେନ୍ଦ୍ରିତ)', 'संक्षिप्त कालचक्र (२५–४२ वर्ष केंद्रित)', 'Focused Span (25–42 yrs)');

  if (o.visible === 'absent') {
    // Note: in Samudrika Shastra, absence of Swasthya Rekha is actually auspicious (free from chronic illness)!
    const absentPhala =
      key === 'swasthya'
        ? T(
            lang,
            'ରେଖା ଅଭାବ ଦୋଷ ନୁହେଁ — ଶାସ୍ତ୍ର ମତରେ ସ୍ୱାସ୍ଥ୍ୟ ରେଖା ନ ରହିବା ଉତ୍ତମ ପ୍ରାକୃତିକ ନିରୋଗତାର ଶୁଭ ଲକ୍ଷଣ।',
            'रेखा अभाव दोष नहीं — शास्त्र मतानुसार स्वास्थ्य रेखा का न होना उत्तम प्राकृतिक निरोगता का शुभ लक्षण है।',
            'Absence is not a defect — in Samudrika Shastra, an absent Health Line signifies natural constitutional immunity.'
          )
        : T(
            lang,
            'ରେଖା ଅଭାବ ଦୋଷ ନୁହେଁ — ସମ୍ବନ୍ଧିତ ଗ୍ରହ ପର୍ବତ ଓ କର୍ମ ବଳରୁ ଏହାର ଫଳ ବିଚାରଣୀୟ।',
            'रेखा अभाव दोष नहीं — संबंधित ग्रह पर्वत व कर्म बल से इसका फल विचारणीय है।',
            'Absence is not a defect — evaluate outcome through planetary mount strength and conscious karma.'
          );
    return {
      key,
      title,
      lakshana: T(
        lang,
        'ରେଖା ଅନୁପସ୍ଥିତ — ପର୍ବତ-ଅଙ୍ଗୁଳିରୁ ଫଳ ଦେଖନ୍ତୁ',
        'रेखा अनुपस्थित — पर्वत-अंगुली से फल देखें',
        'Line absent — read from mounts/fingers'
      ),
      phala: absentPhala,
      source: REKHA_SRC[key],
      upay,
      shloka,
      graha,
      kalaChakra,
      mantra,
    };
  }

  const marks =
    o.marks.join(', ') ||
    T(lang, 'କୌଣସି ବିଶେଷ ଚିହ୍ନ ନାହିଁ', 'कोई विशेष चिह्न नहीं', 'no special marks');

  let phala = '';
  if (o.visible === 'broken') {
    phala += T(
      lang,
      'ଖଣ୍ଡିତ — ସେ ଅବଧିରେ ବାଧା/ପରିବର୍ତ୍ତନ; ରକ୍ଷା ଚିହ୍ନ + ଉପାୟରୁ ରକ୍ଷା। ',
      'खंडित — उस अवधि बाधा/परिवर्तन; रक्षा चिह्न + उपाय से रक्षा। ',
      'Broken — obstacle/change in that period; protection marks + remedy help. '
    );
  }
  if (o.visible === 'faint' || o.depth === 'shallow') {
    phala += T(
      lang,
      'କ୍ଷୀଣ — ଶକ୍ତି ମଧ୍ୟମ; ସାଧନାରୁ ପୁଷ୍ଟି। ',
      'क्षीण — शक्ति मध्यम; साधना से पुष्टि। ',
      'Faint — medium strength; sadhana strengthens. '
    );
  }
  if (o.visible === 'clear' && o.depth === 'deep') {
    phala +=
      T(
        lang,
        'ସ୍ପଷ୍ଟ-ଗଭୀର-ଦୀର୍ଘ — ଶାସ୍ତ୍ରୋକ୍ତ ଶୁଭ ଲକ୍ଷଣ। ',
        'स्पष्ट-गंभीर-दीर्घ — शास्त्रोक्त शुभ लक्षण। ',
        'Clear-deep-long — classical auspicious mark. '
      ) + REKHA_DOMAIN_GOOD[key][lang];
  } else if (o.visible === 'clear') {
    phala +=
      T(
        lang,
        'ସ୍ପଷ୍ଟ ପ୍ରବାହ — ଶୁଭ ଓ ସନ୍ତୁଳିତ ଫଳଦାୟୀ। ',
        'स्पष्ट प्रवाह — शुभ व संतुलित फलदायी। ',
        'Clear flow — auspicious and balanced influence. '
      ) + REKHA_DOMAIN_GOOD[key][lang];
  }
  if (o.length === 'long') {
    phala += T(lang, 'ଦୀର୍ଘତା ସ୍ଥିରତା ପ୍ରଦାନ କରେ। ', 'दीर्घता स्थिरता प्रदान करती है। ', 'Length gives stability. ');
  }
  if (o.length === 'short') {
    phala += T(lang, 'ହ୍ରସ୍ୱ — ସୀମିତ କ୍ଷେତ୍ରରେ କେନ୍ଦ୍ରିତ ଶକ୍ତି। ', 'ह्रस्व — सीमित क्षेत्र में केंद्रित शक्ति। ', 'Short — limited zone. ');
  }
  if (o.marks.includes('cross')) {
    phala += T(lang, 'କ୍ରସ୍: ସଂଘର୍ଷ ସଙ୍କେତ — ଶାନ୍ତି ଉପାୟ। ', 'क्रॉस: संघर्ष संकेत — शांति उपाय। ', 'Cross: struggle sign — pacifying remedy. ');
  }
  if (o.marks.includes('star')) {
    phala += T(lang, 'ତାରା: ବିଶେଷ ଘଟଣା/ଶୁଭ ଚମକ। ', 'तारा: विशेष घटना/शुभ चमक। ', 'Star: special event/fame spark. ');
  }
  if (o.marks.includes('island')) {
    phala += T(lang, 'ଦ୍ୱୀପ: ସ୍ୱାସ୍ଥ୍ୟ ସଂଯମ। ', 'द्वीप: स्वास्थ्य संयम। ', 'Island: guard health. ');
  }
  if (o.marks.includes('triangle')) {
    phala += T(lang, 'ତ୍ରିକୋଣ: ବୁଦ୍ଧି-ସିଦ୍ଧି ଶୁଭ। ', 'त्रिकोण: बुद्धि-सिद्धि शुभ। ', 'Triangle: intellect success. ');
  }
  if (o.marks.includes('square')) {
    phala += T(lang, 'ଚତୁର୍ଭୁଜ: ରକ୍ଷା-କବଚ। ', 'चतुर्भुज: रक्षा-कवच। ', 'Square: protective shield. ');
  }
  if (o.marks.includes('fork')) {
    phala += T(lang, 'ଦ୍ୱିଶାଖା (Fork): ବହୁମୁଖୀ ପ୍ରତିଭା ଓ ଦ୍ୱୈତ ସୁଯୋଗ। ', 'द्विशाखा (Fork): बहुमुखी प्रतिभा व दोहरा अवसर। ', 'Fork: dual talent and versatile path. ');
  }
  if (o.marks.includes('chain')) {
    phala += T(lang, 'ଶୃଙ୍ଖଳ: ପ୍ରାରମ୍ଭିକ ମାନସିକ ଦ୍ୱନ୍ଦ୍ୱ ପରେ ସ୍ଥିରତା। ', 'शृंखला: प्रारंभिक मानसिक द्वंद्व के बाद स्थिरता। ', 'Chain: initial sensitivity followed by steadiness. ');
  }

  const visLabel =
    o.visible === 'clear'
      ? T(lang, 'ସ୍ପଷ୍ଟ', 'स्पष्ट', 'Clear')
      : o.visible === 'faint'
      ? T(lang, 'କ୍ଷୀଣ', 'क्षीण', 'Faint')
      : o.visible === 'broken'
      ? T(lang, 'ଖଣ୍ଡିତ', 'खंडित', 'Broken')
      : T(lang, 'ଅଭାବ', 'अभाव', 'Absent');
  const lenLabel =
    o.length === 'long'
      ? T(lang, 'ଦୀର୍ଘ', 'दीर्घ', 'Long')
      : o.length === 'medium'
      ? T(lang, 'ମଧ୍ୟମ', 'मध्यम', 'Medium')
      : T(lang, 'ହ୍ରସ୍ୱ', 'ह्रस्व', 'Short');
  const depLabel =
    o.depth === 'deep'
      ? T(lang, 'ଗଭୀର', 'गंभीर', 'Deep')
      : o.depth === 'medium'
      ? T(lang, 'ମଧ୍ୟମ', 'मध्यम', 'Medium')
      : T(lang, 'ଉଥିଲା', 'उथला', 'Shallow');

  return {
    key,
    title,
    lakshana:
      T(lang, 'ସ୍ଥିତି: ', 'स्थिति: ', 'State: ') +
      visLabel +
      ', ' +
      lenLabel +
      ', ' +
      depLabel +
      '; ' +
      T(lang, 'ଚିହ୍ନ: ', 'चिह्न: ', 'Marks: ') +
      marks,
    phala: phala.trim(),
    source: REKHA_SRC[key],
    upay,
    shloka,
    graha,
    kalaChakra,
    mantra,
  };
}
