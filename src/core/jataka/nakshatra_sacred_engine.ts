import { NakshatraSacredData } from '../../types/jataka';
import { normalizeDegrees } from '../astronomy/ephemeris';
import { NAKSHATRA_NAMES_TRILINGUAL } from './jataka_localization';

const SACRED_TREES = [
  { or: 'କୁଚିଲା', bot: 'Strychnos nux-vomica', en: 'Poison Nut Tree', hi: 'कुचिला (विषमुष्टि)' },
  { or: 'ଅଁଳା', bot: 'Phyllanthus emblica', en: 'Indian Gooseberry', hi: 'आँवला (आमलकी)' },
  { or: 'ଡିମ୍ବିରି (ଉଦୁମ୍ବର)', bot: 'Ficus glomerata', en: 'Cluster Fig', hi: 'गूलर (उदुम्बर)' },
  { or: 'ଜାମୁ', bot: 'Syzygium cumini', en: 'Black Plum', hi: 'जामुन (जम्बू)' },
  { or: 'ଖଦିର', bot: 'Acacia catechu', en: 'Black Cutch', hi: 'खैर (खदिर)' },
  { or: 'ଅଗୁରୁ (କୃଷ୍ଣ ଅଗରୁ)', bot: 'Aquilaria agallocha', en: 'Agarwood', hi: 'अगरु (कृष्ण अगर)' },
  { or: 'ବାଉଁଶ (ବଂଶ)', bot: 'Bambusa arundinacea', en: 'Giant Bamboo', hi: 'बाँस (वंश)' },
  { or: 'ଅଶ୍ୱତ୍ଥ / ଓସ୍ତ', bot: 'Ficus religiosa', en: 'Sacred Fig', hi: 'पीपल (अश्वत्थ)' },
  { or: 'ନାଗକେଶର', bot: 'Mesua ferrea', en: 'Ceylon Ironwood', hi: 'नागकेसर' },
  { or: 'ବର ଗଛ (ବଟବୃକ୍ଷ)', bot: 'Ficus benghalensis', en: 'Indian Banyan', hi: 'बरगद (वट वृक्ष)' },
  { or: 'ପଳାଶ', bot: 'Butea monosperma', en: 'Flame of the Forest', hi: 'पलाश (ढाक)' },
  { or: 'ପ୍ଲକ୍ଷ / ଖରସାଣ', bot: 'Ficus infectoria', en: 'White Fig', hi: 'पाकड़ (प्लक्ष)' },
  { or: 'ଜୁଈ / ଚାମେଲୀ', bot: 'Jasminum grandiflorum', en: 'Royal Jasmine', hi: 'चमेली (मालती)' },
  { or: 'ବେଲ (ବିଲ୍ୱ)', bot: 'Aegle marmelos', en: 'Golden Apple / Bael', hi: 'बेल (बिल्व)' },
  { or: 'ଅର୍ଜୁନ', bot: 'Terminalia arjuna', en: 'Arjun Tree', hi: 'अर्जुन वृक्ष' },
  { or: 'କଇଥ (କପିତ୍ଥ)', bot: 'Limonia acidissima', en: 'Wood Apple', hi: 'कैथ (कपित्थ)' },
  { or: 'ବଉଳ (ବକୁଳ)', bot: 'Mimusops elengi', en: 'Spanish Cherry', hi: 'मौलसिरी (बकुल)' },
  { or: 'ଶିମିଳି (ଶାଲ୍ମଳି)', bot: 'Bombax ceiba', en: 'Silk Cotton Tree', hi: 'सेमल (शाल्मलि)' },
  { or: 'ଶାଳ', bot: 'Shorea robusta', en: 'Sal Tree', hi: 'साल (शाल वृक्ष)' },
  { or: 'ଅଶୋକ', bot: 'Saraca asoca', en: 'Sorrowless Tree', hi: 'अशोक वृक्ष' },
  { or: 'ପଣସ', bot: 'Artocarpus heterophyllus', en: 'Jackfruit Tree', hi: 'कटहल (पनस)' },
  { or: 'ଅରକ', bot: 'Calotropis gigantea', en: 'Crown Flower', hi: 'आक (अर्क / मदार)' },
  { or: 'ଶମୀ', bot: 'Prosopis cineraria', en: 'Khejri / Shami', hi: 'शमी वृक्ष' },
  { or: 'କଦମ୍ବ', bot: 'Neolamarckia cadamba', en: 'Burflower Tree', hi: 'कदम्ब वृक्ष' },
  { or: 'ଆମ୍ବ (ଆମ୍ର)', bot: 'Mangifera indica', en: 'Indian Mango Tree', hi: 'आम (आम्र)' },
  { or: 'ନିମ (ନିମ୍ବ)', bot: 'Azadirachta indica', en: 'Neem Tree', hi: 'नीम (निम्ब)' },
  { or: 'ମହୁଲ', bot: 'Madhuca longifolia', en: 'Butter Tree', hi: 'महुआ (मधूक)' }
];

// Classical Jyotish Yoni (Animal Totem) per 27 Nakshatras
const NAKSHATRA_ANIMALS: { en: string; hi: string; or: string }[] = [
  { en: 'Horse (Ashwa)', hi: 'अश्व (घोड़ा)', or: 'ଅଶ୍ୱ (ଘୋଡ଼ା)' },
  { en: 'Elephant (Gaja)', hi: 'गज (हाथी)', or: 'ଗଜ (ହାତୀ)' },
  { en: 'Ram / Sheep (Mesha)', hi: 'मेष (भेड़)', or: 'ମେଷ (ମେଣ୍ଢା)' },
  { en: 'Serpent (Sarpa)', hi: 'सर्प (नाग)', or: 'ସର୍ପ (ନାଗ)' },
  { en: 'Serpent (Sarpa)', hi: 'सर्प (नागिन)', or: 'ସର୍ପ (ନାଗୁଣୀ)' },
  { en: 'Dog / Hound (Shwana)', hi: 'श्वान (कुत्ता)', or: 'ଶ୍ୱାନ (କୁକୁର)' },
  { en: 'Cat (Marjara)', hi: 'मार्जार (बिल्ली)', or: 'ମାର୍ଜାର (ବିଲେଇ)' },
  { en: 'Goat (Mesha)', hi: 'बकरा (अज)', or: 'ଅଜ / ଛେଳି' },
  { en: 'Cat (Marjara)', hi: 'मार्जार (बिलाव)', or: 'ମାର୍ଜାର (ବିରାଡ଼ି)' },
  { en: 'Rat / Mouse (Mushaka)', hi: 'मूषक (चूहा)', or: 'ମୂଷିକ (ମୂଷା)' },
  { en: 'Rat / Mouse (Mushaka)', hi: 'मूषक (चूहिया)', or: 'ମୂଷିକା' },
  { en: 'Cow / Bull (Gau / Vrishabha)', hi: 'वृषभ / गौ', or: 'ବୃଷଭ / ଗାଈ' },
  { en: 'Buffalo (Mahisha)', hi: 'महिष (भैंस)', or: 'ମହିଷ' },
  { en: 'Tiger (Vyaghra)', hi: 'व्याघ्र (बाघ)', or: 'ବ୍ୟାଘ୍ର (ବାଘ)' },
  { en: 'Buffalo (Mahisha)', hi: 'महिष (भैंसा)', or: 'ମହିଷ (ମଇଁଷି)' },
  { en: 'Tiger (Vyaghra)', hi: 'व्याघ्र (शेरनी/बाघिन)', or: 'ବ୍ୟାଘ୍ରୀ' },
  { en: 'Deer / Stag (Mriga)', hi: 'मृग (हिरण)', or: 'ହରିଣ (ମୃଗ)' },
  { en: 'Deer / Stag (Mriga)', hi: 'मृग (कस्तूरी मृग)', or: 'କସ୍ତୁରୀ ମୃଗ' },
  { en: 'Dog / Hound (Shwana)', hi: 'श्वान', or: 'ଶ୍ୱାନ' },
  { en: 'Monkey (Vanara)', hi: 'वानर (बंदर)', or: 'ବାନର' },
  { en: 'Mongoose (Nakula)', hi: 'नकुल (नेवला)', or: 'ନେଉଳ' },
  { en: 'Monkey (Vanara)', hi: 'वानर', or: 'ବାନର' },
  { en: 'Lion (Simha)', hi: 'सिंह (शेरनी)', or: 'ସିଂହୀ' },
  { en: 'Horse (Ashwa)', hi: 'अश्व (घोड़ी)', or: 'ଅଶ୍ୱା' },
  { en: 'Lion (Simha)', hi: 'सिंह (शेर)', or: 'ସିଂହ' },
  { en: 'Cow (Gau)', hi: 'गौ (कामधेनु)', or: 'କାମଧେନୁ ଗାଈ' },
  { en: 'Elephant (Gaja)', hi: 'गजराज', or: 'ଐରାବତ ହସ୍ତୀ' }
];

const DEITIES = [
  { name: { en: 'Ashwini Kumaras (Divine Healers)', hi: 'अश्विनी कुमार', or: 'ଅଶ୍ୱିନୀ କୁମାର (ଦେବ ବୈଦ୍ୟ)' }, mantra: 'ଓଁ ଅଶ୍ୱିନୀକୁମାରାଭ୍ୟାଂ ନମଃ' },
  { name: { en: 'Yama (Lord of Dharma & Truth)', hi: 'यमराज', or: 'ଯମରାଜ (ଧର୍ମରାଜ)' }, mantra: 'ଓଁ ଯମାୟ ନମଃ' },
  { name: { en: 'Agni (Cosmic Sacred Fire)', hi: 'अग्नि देव', or: 'ଅଗ୍ନି ଦେବ' }, mantra: 'ଓଁ ଅଗ୍ନୟେ ନମଃ' },
  { name: { en: 'Prajapati / Brahma (Creator)', hi: 'प्रजापति ब्रह्मा', or: 'ପ୍ରଜାପତି ବ୍ରହ୍ମା' }, mantra: 'ଓଁ ପ୍ରଜାପତୟେ ନମଃ' },
  { name: { en: 'Soma / Chandra (Nectar of Immortality)', hi: 'सोम देव', or: 'ସୋମ ଦେବ (ଚନ୍ଦ୍ର)' }, mantra: 'ଓଁ ସୋମାୟ ନମଃ' },
  { name: { en: 'Rudra (Transformative Cosmic Power)', hi: 'रुद्र देव', or: 'ଭଗବାନ ରୁଦ୍ର' }, mantra: 'ଓଁ ରୁଦ୍ରାୟ ନମଃ' },
  { name: { en: 'Aditi (Cosmic Mother of Gods)', hi: 'माता अदिति', or: 'ଦେବମାତା ଅଦିତି' }, mantra: 'ଓଁ ଅଦିତୟେ ନମଃ' },
  { name: { en: 'Brihaspati (Divine Counselor)', hi: 'देवगुरु बृहस्पति', or: 'ଦେବଗୁରୁ ବୃହସ୍ପତି' }, mantra: 'ଓଁ ବୃହସ୍ପତୟେ ନମଃ' },
  { name: { en: 'Sarpas / Nagaraja (Primordial Kundalini)', hi: 'सर्प / नागराज', or: 'ନାଗରାଜ (ଅନନ୍ତ)' }, mantra: 'ଓଁ ସର୍ପେଭ୍ୟୋ ନମଃ' },
  { name: { en: 'Pitris (Ancestral Guardian Spirits)', hi: 'पितृ देव', or: 'ପିତୃଗଣ' }, mantra: 'ଓଁ ପିତୃଭ୍ୟୋ ନମଃ' },
  { name: { en: 'Bhaga (Bestower of Wealth & Prosperity)', hi: 'भग देव', or: 'ଭଗ ଦେବ (ସୌଭାଗ୍ୟ ପ୍ରଦାତା)' }, mantra: 'ଓଁ ଭଗାୟ ନମଃ' },
  { name: { en: 'Aryama (God of Honor, Alliances & Sun)', hi: 'अर्यमा देव', or: 'ଅର୍ଯ୍ୟମା ଦେବ' }, mantra: 'ଓଁ ଅର୍ଯ୍ୟମ୍ଣେ ନମଃ' },
  { name: { en: 'Savitur (Golden Divine Sun of Awakening)', hi: 'सविता देव', or: 'ସବିତୃ ଦେବ (ସୂର୍ଯ୍ୟନାରାୟଣ)' }, mantra: 'ଓଁ ସବିତ୍ରେ ନମଃ' },
  { name: { en: 'Vishwakarma (Divine Architect of Cosmos)', hi: 'विश्वकर्मा देव', or: 'ଦେବଶିଳ୍ପୀ ବିଶ୍ୱକର୍ମା' }, mantra: 'ଓଁ ବିଶ୍ୱକର୍ମଣେ ନମଃ' },
  { name: { en: 'Vayu (Lord of Wind & Prana Life-Force)', hi: 'वायु देव', or: 'ପବନ ଦେବ (ବାୟୁ)' }, mantra: 'ଓଁ ବାୟବେ ନମଃ' },
  { name: { en: 'Indragni (Dual Deities of Triumph & Light)', hi: 'इन्द्राग्नि देव', or: 'ଇନ୍ଦ୍ରାଗ୍ନି ଦେବ' }, mantra: 'ଓଁ ଇନ୍ଦ୍ରାଗ୍ନିଭ୍ୟାଂ ନମଃ' },
  { name: { en: 'Mitra (Divine Harmonizer & Friendship)', hi: 'मित्र देव', or: 'ମିତ୍ର ଦେବ' }, mantra: 'ଓଁ ମିତ୍ରାୟ ନମଃ' },
  { name: { en: 'Indra (King of Celestial Devas)', hi: 'देवराज इंद्र', or: 'ଦେବରାଜ ଇନ୍ଦ୍ର' }, mantra: 'ଓଁ ଇନ୍ଦ୍ରାୟ ନମଃ' },
  { name: { en: 'Nirriti (Goddess of Dissolution & Roots)', hi: 'निरृति देवी', or: 'ଦେବୀ ନିଋତି' }, mantra: 'ଓଁ ନିଋତୟେ ନମଃ' },
  { name: { en: 'Apas (Cosmic Primordial Waters)', hi: 'आपः देवी', or: 'ଆପଃ (ବରୁଣ / ଦୈବୀ ଜଳ)' }, mantra: 'ଓଁ ଅଦ୍ଭ୍ୟୋ ନମଃ' },
  { name: { en: 'Vishwadevas (Universal Cosmic Protectors)', hi: 'विश्वेदेव', or: 'ବିଶ୍ୱେଦେବାଃ' }, mantra: 'ଓଁ ବିଶ୍ୱେଦେବେଭ୍ୟୋ ନମଃ' },
  { name: { en: 'Lord Vishnu (Supreme Preserver)', hi: 'भगवान श्री विष्णु', or: 'ଭଗବାନ ଶ୍ରୀ ବିଷ୍ଣୁ / ଜଗନ୍ନାଥ' }, mantra: 'ଓଁ ନମୋ ଭଗବତେ ବାସୁଦେବାୟ' },
  { name: { en: 'Ashta Vasus (Elemental Lords of Abundance)', hi: 'अष्ट वसु', or: 'ଅଷ୍ଟ ବସୁ' }, mantra: 'ଓଁ ବସୁଭ୍ୟୋ ନମଃ' },
  { name: { en: 'Varuna (Lord of Cosmic Law & Oceans)', hi: 'वरुण देव', or: 'ବରୁଣ ଦେବ' }, mantra: 'ଓଁ ବରୁଣାୟ ନମଃ' },
  { name: { en: 'Aja Ekapada (One-Footed Cosmic Fire Ascetic)', hi: 'अज एकपाद', or: 'ଅଜ ଏକପାଦ (ରୁଦ୍ରାବତାର)' }, mantra: 'ଓଁ ଅଜୈକପାଦେ ନମଃ' },
  { name: { en: 'Ahirbudhnya (Serpent of Deep Primordial Abyss)', hi: 'अहिर्बुध्न्य', or: 'ଅହିର୍ବୁଧ୍ନ୍ୟ (ଗଭୀର ଜଳଜ ରୁଦ୍ର)' }, mantra: 'ଓଁ ଅହିର୍ବୁଧ୍ନ୍ୟାୟ ନମଃ' },
  { name: { en: 'Pushan (Protector of Travelers & Souls)', hi: 'पूषा देव', or: 'ପୂଷା ଦେବ (ପଥ ପ୍ରଦର୍ଶକ)' }, mantra: 'ଓଁ ପୂଷ୍ଣେ ନମଃ' }
];

const DEITY_MANTRAS_LOCALIZED: { hi: string; en: string }[] = [
  { hi: 'ॐ अश्विनीकुमाराभ्यां नमः', en: 'Om Ashvini-Kumarabhyam Namah' },
  { hi: 'ॐ यमाय नमः', en: 'Om Yamaya Namah' },
  { hi: 'ॐ अग्नये नमः', en: 'Om Agnaye Namah' },
  { hi: 'ॐ प्रजापतये नमः', en: 'Om Prajapataye Namah' },
  { hi: 'ॐ सोमाय नमः', en: 'Om Somaya Namah' },
  { hi: 'ॐ रुद्राय नमः', en: 'Om Rudraya Namah' },
  { hi: 'ॐ अदितये नमः', en: 'Om Aditaye Namah' },
  { hi: 'ॐ बृहस्पतये नमः', en: 'Om Brihaspataye Namah' },
  { hi: 'ॐ सर्पेभ्यो नमः', en: 'Om Sarpebhyo Namah' },
  { hi: 'ॐ पितृभ्यो नमः', en: 'Om Pitribhyo Namah' },
  { hi: 'ॐ भगाय नमः', en: 'Om Bhagaya Namah' },
  { hi: 'ॐ अर्यम्णे नमः', en: 'Om Aryamne Namah' },
  { hi: 'ॐ सवित्रे नमः', en: 'Om Savitre Namah' },
  { hi: 'ॐ विश्वकर्मणे नमः', en: 'Om Vishwakarmane Namah' },
  { hi: 'ॐ वायवे नमः', en: 'Om Vayave Namah' },
  { hi: 'ॐ इन्द्राग्निभ्यां नमः', en: 'Om Indragnibhyam Namah' },
  { hi: 'ॐ मित्राय नमः', en: 'Om Mitraya Namah' },
  { hi: 'ॐ इन्द्राय नमः', en: 'Om Indraya Namah' },
  { hi: 'ॐ निरृतये नमः', en: 'Om Nirritaye Namah' },
  { hi: 'ॐ अद्भ्यो नमः', en: 'Om Adbhyo Namah' },
  { hi: 'ॐ विश्वेदेवेभ्यो नमः', en: 'Om Vishwadevebhyo Namah' },
  { hi: 'ॐ नमो भगवते वासुदेवाय', en: 'Om Namo Bhagavate Vasudevaya' },
  { hi: 'ॐ वसुभ्यो नमः', en: 'Om Vasubhyo Namah' },
  { hi: 'ॐ वरुणाय नमः', en: 'Om Varunaya Namah' },
  { hi: 'ॐ अजैकपादे नमः', en: 'Om Ajaikapade Namah' },
  { hi: 'ॐ अहिर्बुध्न्याय नमः', en: 'Om Ahirbudhnyaya Namah' },
  { hi: 'ॐ पूष्णे नमः', en: 'Om Pushne Namah' }
];

const SYMBOLS = [
  { en: "Horse's Head", hi: 'अश्व का मुख', or: 'ଅଶ୍ୱର ମସ୍ତକ' },
  { en: 'Yoni / Triangle of Creation', hi: 'योनि / सृष्टि त्रिकोण', or: 'ଯୋନି / ତ୍ରିକୋଣ' },
  { en: 'Razor / Flame', hi: 'क्षुर / अग्नि शिखा', or: 'ଛୁରି / ଅଗ୍ନିଶିଖା' },
  { en: 'Temple Chariot / Cart', hi: 'रथ / शकट', or: 'ମନ୍ଦିର ରଥ' },
  { en: "Deer's Head", hi: 'मृगशीर्ष', or: 'ହରିଣର ମସ୍ତକ' },
  { en: 'Teardrop / Diamond', hi: 'अश्रुबिंदु / वज्र', or: 'ଅଶ୍ରୁବିନ୍ଦୁ / ହୀରା' },
  { en: 'Bow and Quiver of Arrows', hi: 'धनुष एवं बाण', or: 'ଧନୁ ଓ ତୂଣୀର' },
  { en: "Cow's Udder / Golden Lotus", hi: 'गो-स्तन / कमल', or: 'ଧେନୁସ୍ତନ / ପଦ୍ମ' },
  { en: 'Coiled Serpent', hi: 'कुंडलित सर्प', or: 'କୁଣ୍ଡଳୀକୃତ ସର୍ପ' },
  { en: 'Royal Throne / Palanquin', hi: 'राज सिंहासन / पालकी', or: 'ରାଜ ସିଂହାସନ' },
  { en: 'Front Legs of Couch', hi: 'शय्या के अग्र पाद', or: 'ପଲଙ୍କର ଅଗ୍ରଭାଗ' },
  { en: 'Back Legs of Couch', hi: 'शय्या के पश्च पाद', or: 'ପଲଙ୍କର ପୃଷ୍ଠଭାଗ' },
  { en: 'Open Benevolent Palm', hi: 'हस्त कमल (खुली हथेली)', or: 'ଉନ୍ମୁକ୍ତ ହସ୍ତ ପଦ୍ମ' },
  { en: 'Bright Luminous Pearl / Gem', hi: 'दीप्तिमान मणि / मोती', or: 'ଉଜ୍ଜ୍ୱଳ ମଣି / ମୁକ୍ତା' },
  { en: 'Young Tender Shoot of Plant', hi: 'अंकुरित प्रवाल', or: 'ଅଙ୍କୁରିତ ନବପଲ୍ଲବ' },
  { en: "Triumphal Arch / Potter's Wheel", hi: 'विजय तोरण / चक्र', or: 'ବିଜୟ ତୋରଣ' },
  { en: 'Blossoming Lotus / Row of Offerings', hi: 'प्रफुल्लित कमल', or: 'ପ୍ରସ୍ଫୁଟିତ ପଦ୍ମଫୁଲ' },
  { en: 'Circular Amulet / Royal Umbrella', hi: 'कुंडल / छत्र', or: 'ରାଜ ଛତ୍ର / କବଚ' },
  { en: 'Tied Bundle of Roots', hi: 'मूल समूह (जड़ों का गुच्छा)', or: 'ମୂଳ ବନ୍ଧନ' },
  { en: 'Winnowing Basket / Elephant Tusk', hi: 'शूर्प (सूप) / हस्तिदंत', or: 'କୁଲା / ହାତୀଦାନ୍ତ' },
  { en: 'Elephant Tusk / Planks of Cot', hi: 'हस्तिदंत', or: 'ହସ୍ତୀ ଦନ୍ତ' },
  { en: 'Three Divine Footprints / Ear of Wisdom', hi: 'त्रिविक्रम पदचिह्न / कर्ण', or: 'ତ୍ରିବିକ୍ରମ ପଦଚିହ୍ନ / କାନ' },
  { en: 'Mridanga / Musical Damaru', hi: 'मृदंग / डमरू', or: 'ମୃଦଙ୍ଗ / ଡମ୍ବରୁ' },
  { en: 'Empty Circle / 100 Physicians', hi: 'शतभिषज (वृत्त)', or: 'ଖାଲି ବୃତ୍ତ / ଶତଭିଷକ' },
  { en: 'Front of Funeral Bed / Two-Faced Man', hi: 'खट्वा पाद', or: 'ଦ୍ୱିମୁଖୀ ପୁରୁଷ' },
  { en: 'Back of Funeral Bed / Deep Sea Serpent', hi: 'सागर सर्प', or: 'ସାଗର ସର୍ପ' },
  { en: 'Pair of Swimming Fish', hi: 'मीन युगल', or: 'ମତ୍ସ୍ୟ ଯୁଗଳ' }
];

export function calculateNakshatraSacredLore(
  moonLongitude: number
): NakshatraSacredData {
  const normDeg = normalizeDegrees(moonLongitude);
  const nakIndex = Math.min(26, Math.floor(normDeg / (360 / 27)));
  const degInNak = normDeg % (360 / 27);
  const pada = Math.min(4, Math.floor(degInNak / (360 / 108)) + 1);

  const nakNames = NAKSHATRA_NAMES_TRILINGUAL[nakIndex] || NAKSHATRA_NAMES_TRILINGUAL[0];
  const tree = SACRED_TREES[nakIndex];
  const deity = DEITIES[nakIndex];
  const symbol = SYMBOLS[nakIndex];
  const animal = NAKSHATRA_ANIMALS[nakIndex] || NAKSHATRA_ANIMALS[0];

  // Each quarter belongs to one of the four aims of life, by tradition.
  const PADA_AIM = [
    { en: 'Dharma', hi: 'धर्म', or: 'ଧର୍ମ' },
    { en: 'Artha (means of living)', hi: 'अर्थ', or: 'ଅର୍ଥ' },
    { en: 'Kama (wish)', hi: 'काम', or: 'କାମ' },
    { en: 'Moksha', hi: 'मोक्ष', or: 'ମୋକ୍ଷ' },
  ][pada - 1];

  return {
    nakshatraName: { en: nakNames.en, hi: nakNames.hi, or: nakNames.or },
    pada,
    sacredTree: {
      odiaName: tree.or,
      localizedName: { or: tree.or, hi: tree.hi, en: tree.en },
      botanicalName: tree.bot,
      englishName: tree.en,
      spiritualSignificance: {
        en: `Tradition names ${tree.en} (${tree.bot}) as the tree of ${nakNames.en}. People plant it or look after one.`,
        hi: `परंपरा में ${tree.hi} को ${nakNames.hi} नक्षत्र का वृक्ष माना जाता है। लोग इसे लगाते या इसकी सेवा करते हैं।`,
        or: `ପରମ୍ପରାରେ ${tree.or}କୁ ${nakNames.or} ନକ୍ଷତ୍ରର ବୃକ୍ଷ ମାନନ୍ତି। ଲୋକେ ଏହାକୁ ଲଗାନ୍ତି ବା ଏହାର ସେବା କରନ୍ତି।`
      }
    },
    deity: {
      name: deity.name,
      mantra: deity.mantra,
      mantraLocalized: {
        or: deity.mantra,
        hi: DEITY_MANTRAS_LOCALIZED[nakIndex]?.hi || deity.mantra,
        en: DEITY_MANTRAS_LOCALIZED[nakIndex]?.en || 'Om Namo Narayana',
      },
      blessing: {
        en: `${deity.name.en}: the deity of ${nakNames.en}. By tradition remembered on the day of one's birth star.`,
        hi: `${nakNames.hi} के देवता: ${deity.name.hi}। परंपरा में जन्म नक्षत्र के दिन इनका स्मरण किया जाता है।`,
        or: `${nakNames.or}ର ଦେବତା: ${deity.name.or}। ପରମ୍ପରାରେ ଜନ୍ମ ନକ୍ଷତ୍ର ଦିନ ଏହାଙ୍କ ସ୍ମରଣ କରାଯାଏ।`
      }
    },
    symbol,
    animal,
    padaDestiny: {
      en: `Quarter ${pada} of ${nakNames.en}. By tradition the four quarters stand for the four aims of life; this one is the quarter of ${PADA_AIM.en}.`,
      hi: `${nakNames.hi} का चरण ${pada}। परंपरा में चार चरण जीवन के चार पुरुषार्थ माने जाते हैं; यह ${PADA_AIM.hi} का चरण है।`,
      or: `${nakNames.or}ର ପାଦ ${pada}। ପରମ୍ପରାରେ ଚାରି ପାଦକୁ ଜୀବନର ଚାରି ପୁରୁଷାର୍ଥ ମାନନ୍ତି; ଏହା ${PADA_AIM.or} ପାଦ।`,
    }
  };
}
