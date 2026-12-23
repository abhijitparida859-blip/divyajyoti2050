import {
  PlanetName,
  PlanetPosition,
  GemstoneRecommendation,
  RudrakshaRecommendation,
  VedicRemediesData,
  GocharaData,
  GocharaTransitPlanet,
  SadeSatiInfo,
  ShadbalaSummary,
  KalaSarpaInfo,
  ManglikInfo
} from '../../types/jataka';
import { RASHI_LORDS, ZODIAC_SIGNS } from './kundali_engine';
import { calculatePlanetaryPositions } from '../astronomy/ephemeris';
import { formatHouseOrdinal, getLocalizedPlanet, getLocalizedSign } from './jataka_localization';

const GEMSTONE_CATALOG: Record<PlanetName, {
  gem: { en: string; hi: string; or: string };
  metal: { en: string; hi: string; or: string };
  finger: { en: string; hi: string; or: string };
  mantra: string;
  mantraLocalized: { en: string; hi: string; or: string };
  day: { en: string; hi: string; or: string };
}> = {
  Surya:   { gem: { en: 'Ruby (Manikya)', hi: 'माणिक्य', or: 'ମାଣିକ୍ୟ' }, metal: { en: 'Gold or Copper', hi: 'स्वर्ण या तांबा', or: 'ସୁନା ବା ତମ୍ବା' }, finger: { en: 'Ring Finger', hi: 'अनामिका', or: 'ଅନାମିକା' }, mantra: 'ॐ घृणिः सूर्याय नमः', mantraLocalized: { en: 'Om Ghrinih Suryaya Namah', hi: 'ॐ घृणिः सूर्याय नमः', or: 'ଓଁ ଘୃଣିଃ ସୂର୍ଯ୍ୟାୟ ନମଃ' }, day: { en: 'Sunday Morning', hi: 'रविवार प्रातः', or: 'ରବିବାର ସକାଳ' } },
  Chandra: { gem: { en: 'Pearl (Moti)', hi: 'मोती', or: 'ମୋତି' }, metal: { en: 'Silver', hi: 'चांदी', or: 'ରୂପା' }, finger: { en: 'Little Finger', hi: 'कनिष्ठिका', or: 'କନିଷ୍ଠିକା' }, mantra: 'ॐ सों सोमाय नमः', mantraLocalized: { en: 'Om Som Somaya Namah', hi: 'ॐ सों सोमाय नमः', or: 'ଓଁ ସୋଂ ସୋମାୟ ନମଃ' }, day: { en: 'Monday Evening', hi: 'सोमवार सायं', or: 'ସୋମବାର ସନ୍ଧ୍ୟା' } },
  Mangala: { gem: { en: 'Red Coral (Moonga)', hi: 'मूँगा', or: 'ପୋହଳା' }, metal: { en: 'Gold or Copper', hi: 'स्वर्ण या तांबा', or: 'ସୁନା ବା ତମ୍ବା' }, finger: { en: 'Ring Finger', hi: 'अनामिका', or: 'ଅନାମିକା' }, mantra: 'ॐ अं अंगारकाय नमः', mantraLocalized: { en: 'Om Am Angarakaya Namah', hi: 'ॐ अं अंगारकाय नमः', or: 'ଓଁ ଅଂ ଅଙ୍ଗାରକାୟ ନମଃ' }, day: { en: 'Tuesday Morning', hi: 'मंगलवार प्रातः', or: 'ମଙ୍ଗଳବାର ସକାଳ' } },
  Budha:   { gem: { en: 'Emerald (Panna)', hi: 'पन्ना', or: 'ମରକତ / ପାନ୍ନା' }, metal: { en: 'Gold or Bronze', hi: 'स्वर्ण या कांसा', or: 'ସୁନା ବା କଂସା' }, finger: { en: 'Little Finger', hi: 'कनिष्ठिका', or: 'କନିଷ୍ଠିକା' }, mantra: 'ॐ बुं बुधाय नमः', mantraLocalized: { en: 'Om Bum Budhaya Namah', hi: 'ॐ बुं बुधाय नमः', or: 'ଓଁ ବୁଂ ବୁଧାୟ ନମଃ' }, day: { en: 'Wednesday Morning', hi: 'बुधवार प्रातः', or: 'ବୁଧବାର ସକାଳ' } },
  Guru:    { gem: { en: 'Yellow Sapphire (Pukhraj)', hi: 'पुखराज', or: 'ପୋଖରାଜ' }, metal: { en: 'Pure Gold', hi: 'स्वर्ण', or: 'ଶୁଦ୍ଧ ସୁବର୍ଣ୍ଣ' }, finger: { en: 'Index Finger', hi: 'तर्जनी', or: 'ତର୍ଜନୀ' }, mantra: 'ॐ बृं बृहस्पतये नमः', mantraLocalized: { en: 'Om Brim Brihaspataye Namah', hi: 'ॐ बृं बृहस्पतये नमः', or: 'ଓଁ ବୃଂ ବୃହସ୍ପତୟେ ନମଃ' }, day: { en: 'Thursday Morning', hi: 'गुरुवार प्रातः', or: 'ଗୁରୁବାର ସକାଳ' } },
  Shukra:  { gem: { en: 'Diamond or White Zircon', hi: 'हीरा / श्वेत जरकन', or: 'ହୀରା / ଧଳା ଜରକନ୍' }, metal: { en: 'Platinum or Silver', hi: 'चांदी या प्लैटिनम', or: 'ରୂପା ବା ପ୍ଲାଟିନମ୍' }, finger: { en: 'Middle or Little Finger', hi: 'मध्यमा या कनिष्ठिका', or: 'ମଧ୍ୟମା ବା କନିଷ୍ଠିକା' }, mantra: 'ॐ शुं शुक्राय नमः', mantraLocalized: { en: 'Om Shum Shukraya Namah', hi: 'ॐ शुं शुक्राय नमः', or: 'ଓଁ ଶୁଂ ଶୁକ୍ରାୟ ନମଃ' }, day: { en: 'Friday Morning', hi: 'शुक्रवार प्रातः', or: 'ଶୁକ୍ରବାର ସକାଳ' } },
  Shani:   { gem: { en: 'Blue Sapphire (Neelam) or Amethyst', hi: 'नीलम / कटैला', or: 'ନୀଳା / କଟେଲା' }, metal: { en: 'Iron or Panchadhatu', hi: 'पंचधातु या लोहा', or: 'ପଞ୍ଚଧାତୁ ବା ଲୁହା' }, finger: { en: 'Middle Finger', hi: 'मध्यमा', or: 'ମଧ୍ୟମା' }, mantra: 'ॐ शं शनैश्चराय नमः', mantraLocalized: { en: 'Om Sham Shanaishcharaya Namah', hi: 'ॐ शं शनैश्चराय नमः', or: 'ଓଁ ଶଂ ଶନୈଶ୍ଚରାୟ ନମଃ' }, day: { en: 'Saturday Evening', hi: 'शनिवार सायं', or: 'ଶନିବାର ସନ୍ଧ୍ୟା' } },
  Rahu:    { gem: { en: 'Hessonite Garnet (Gomed)', hi: 'गोमेद', or: 'ଗୋମେଦ' }, metal: { en: 'Silver or Ashtadhatu', hi: 'चांदी या अष्टधातु', or: 'ରୂପା ବା ଅଷ୍ଟଧାତୁ' }, finger: { en: 'Middle Finger', hi: 'मध्यमा', or: 'ମଧ୍ୟମା' }, mantra: 'ॐ रां राहवे नमः', mantraLocalized: { en: 'Om Ram Rahave Namah', hi: 'ॐ रां राहवे नमः', or: 'ଓଁ ରାଂ ରାହବେ ନମଃ' }, day: { en: 'Saturday Night', hi: 'शनिवार रात्रि', or: 'ଶନିବାର ରାତ୍ରି' } },
  Ketu:    { gem: { en: 'Cat\'s Eye (Lehsuniya)', hi: 'लहसुनिया', or: 'ବୈଦୂର୍ଯ୍ୟ / ଲହସୁଣିଆ' }, metal: { en: 'Panchadhatu', hi: 'पंचधातु', or: 'ପଞ୍ଚଧାତୁ' }, finger: { en: 'Middle or Ring Finger', hi: 'मध्यमा या अनामिका', or: 'ମଧ୍ୟମା ବା ଅନାମିକା' }, mantra: 'ॐ कें केतवे नमः', mantraLocalized: { en: 'Om Kem Ketave Namah', hi: 'ॐ कें केतवे नमः', or: 'ଓଁ କେଂ କେତବେ ନମଃ' }, day: { en: 'Tuesday Night', hi: 'मंगलवार रात्रि', or: 'ମଙ୍ଗଳବାର ରାତ୍ରି' } }
};

const RUDRAKSHA_BY_PLANET: Record<PlanetName, RudrakshaRecommendation> = {
  Surya: {
    mukhi: 1,
    name: { en: '1 Mukhi Rudraksha (Eka Mukhi Shiva)', hi: 'एकमुखी रुद्राक्ष', or: 'ଏକମୁଖୀ ରୁଦ୍ରାକ୍ଷ' },
    deity: { en: 'Lord Shiva (Paramashiva)', hi: 'परमशिव', or: 'ପରମଶିବ' },
    rulingPlanet: 'Surya',
    benefits: { en: 'By tradition worn for the Sun, with a prayer for self-confidence. It is not a medicine.', hi: 'परंपरा में सूर्य के लिए पहना जाता है, भाव: आत्मबल। यह दवा नहीं है।', or: 'ପରମ୍ପରାରେ ସୂର୍ଯ୍ୟଙ୍କ ପାଇଁ ପିନ୍ଧାଯାଏ, ଭାବ: ଆତ୍ମବଳ। ଏହା ଔଷଧ ନୁହେଁ।' },
    mantra: 'ॐ ह्रीं नमः',
    mantraLocalized: { en: 'Om Hreem Namah', hi: 'ॐ ह्रीं नमः', or: 'ଓଁ ହ୍ରୀଂ ନମଃ' }
  },
  Chandra: {
    mukhi: 2,
    name: { en: '2 Mukhi Rudraksha (Ardhanarishvara)', hi: 'द्विमुखी रुद्राक्ष', or: 'ଦ୍ୱିମୁଖୀ ରୁଦ୍ରାକ୍ଷ' },
    deity: { en: 'Ardhanarishvara (Shiva-Shakti)', hi: 'अर्धनारीश्वर', or: 'ଅର୍ଦ୍ଧନାରୀଶ୍ୱର' },
    rulingPlanet: 'Chandra',
    benefits: { en: 'By tradition worn for the Moon, with a prayer for peace of mind. It is not a medicine.', hi: 'परंपरा में चंद्र के लिए पहना जाता है, भाव: मन की शांति। यह दवा नहीं है।', or: 'ପରମ୍ପରାରେ ଚନ୍ଦ୍ରଙ୍କ ପାଇଁ ପିନ୍ଧାଯାଏ, ଭାବ: ମନର ଶାନ୍ତି। ଏହା ଔଷଧ ନୁହେଁ।' },
    mantra: 'ॐ नमः',
    mantraLocalized: { en: 'Om Namah', hi: 'ॐ नमः', or: 'ଓଁ ନମଃ' }
  },
  Mangala: {
    mukhi: 3,
    name: { en: '3 Mukhi Rudraksha (Agni Deva)', hi: 'त्रिमुखी रुद्राक्ष', or: 'ତ୍ରିମୁଖୀ ରୁଦ୍ରାକ୍ଷ' },
    deity: { en: 'Lord Agni (Fire Deity)', hi: 'अग्नि देव', or: 'ଅଗ୍ନିଦେବ' },
    rulingPlanet: 'Mangala',
    benefits: { en: 'By tradition worn for Mars, with a prayer for courage. It is not a medicine.', hi: 'परंपरा में मंगल के लिए पहना जाता है, भाव: साहस। यह दवा नहीं है।', or: 'ପରମ୍ପରାରେ ମଙ୍ଗଳଙ୍କ ପାଇଁ ପିନ୍ଧାଯାଏ, ଭାବ: ସାହସ। ଏହା ଔଷଧ ନୁହେଁ।' },
    mantra: 'ॐ क्लीं नमः',
    mantraLocalized: { en: 'Om Kleem Namah', hi: 'ॐ क्लीं नमः', or: 'ଓଁ କ୍ଲୀଂ ନମଃ' }
  },
  Budha: {
    mukhi: 4,
    name: { en: '4 Mukhi Rudraksha (Chaturmukha Brahma)', hi: 'चतुर्मुखी रुद्राक्ष', or: 'ଚତୁର୍ମୁଖୀ ରୁଦ୍ରାକ୍ଷ' },
    deity: { en: 'Lord Brahma', hi: 'भगवान ब्रह्मा', or: 'ପ୍ରଭୁ ବ୍ରହ୍ମା' },
    rulingPlanet: 'Budha',
    benefits: { en: 'By tradition worn for Mercury, with a prayer for intellect and speech. It is not a medicine.', hi: 'परंपरा में बुध के लिए पहना जाता है, भाव: बुद्धि और वाणी। यह दवा नहीं है।', or: 'ପରମ୍ପରାରେ ବୁଧଙ୍କ ପାଇଁ ପିନ୍ଧାଯାଏ, ଭାବ: ବୁଦ୍ଧି ଓ ବାଣୀ। ଏହା ଔଷଧ ନୁହେଁ।' },
    mantra: 'ॐ ह्रीं नमः',
    mantraLocalized: { en: 'Om Hreem Namah', hi: 'ॐ ह्रीं नमः', or: 'ଓଁ ହ୍ରୀଂ ନମଃ' }
  },
  Guru: {
    mukhi: 5,
    name: { en: '5 Mukhi Rudraksha (Pancha Brahma)', hi: 'पंचमुखी रुद्राक्ष', or: 'ପଞ୍ଚମୁଖୀ ରୁଦ୍ରାକ୍ଷ' },
    deity: { en: 'Lord Shiva (Kalagni Rudra)', hi: 'कालाग्नि रुद्र', or: 'କାଳାଗ୍ନି ରୁଦ୍ର' },
    rulingPlanet: 'Guru',
    benefits: { en: 'By tradition worn for Jupiter, with a prayer for knowledge and dharma. It is not a medicine.', hi: 'परंपरा में गुरु के लिए पहना जाता है, भाव: ज्ञान और धर्म। यह दवा नहीं है।', or: 'ପରମ୍ପରାରେ ଗୁରୁଙ୍କ ପାଇଁ ପିନ୍ଧାଯାଏ, ଭାବ: ଜ୍ଞାନ ଓ ଧର୍ମ। ଏହା ଔଷଧ ନୁହେଁ।' },
    mantra: 'ॐ ह्रीं नमः',
    mantraLocalized: { en: 'Om Hreem Namah', hi: 'ॐ ह्रीं नमः', or: 'ଓଁ ହ୍ରୀଂ ନମଃ' }
  },
  Shukra: {
    mukhi: 6,
    name: { en: '6 Mukhi Rudraksha (Kartikeya)', hi: 'षटमुखी रुद्राक्ष', or: 'ଷଣ୍ମୁଖୀ ରୁଦ୍ରାକ୍ଷ' },
    deity: { en: 'Lord Kartikeya', hi: 'भगवान कार्तिकेय', or: 'ଶ୍ରୀ କାର୍ତ୍ତିକେୟ' },
    rulingPlanet: 'Shukra',
    benefits: { en: 'By tradition worn for Venus, with a prayer for art and married life. It is not a medicine.', hi: 'परंपरा में शुक्र के लिए पहना जाता है, भाव: कला और दांपत्य। यह दवा नहीं है।', or: 'ପରମ୍ପରାରେ ଶୁକ୍ରଙ୍କ ପାଇଁ ପିନ୍ଧାଯାଏ, ଭାବ: କଳା ଓ ଦାମ୍ପତ୍ୟ। ଏହା ଔଷଧ ନୁହେଁ।' },
    mantra: 'ॐ ह्रीं हुं नमः',
    mantraLocalized: { en: 'Om Hreem Hum Namah', hi: 'ॐ ह्रीं हुं नमः', or: 'ଓଁ ହ୍ରୀଂ ହୁଂ ନମଃ' }
  },
  Shani: {
    mukhi: 7,
    name: { en: '7 Mukhi Rudraksha (Mahalakshmi)', hi: 'सप्तमुखी रुद्राक्ष', or: 'ସପ୍ତମୁଖୀ ରୁଦ୍ରାକ୍ଷ' },
    deity: { en: 'Goddess Mahalakshmi', hi: 'माँ महालक्ष्मी', or: 'ମା’ ମହାଲକ୍ଷ୍ମୀ' },
    rulingPlanet: 'Shani',
    benefits: { en: 'By tradition worn for Saturn, with a prayer for patience in labour. It is not a medicine.', hi: 'परंपरा में शनि के लिए पहना जाता है, भाव: परिश्रम में धैर्य। यह दवा नहीं है।', or: 'ପରମ୍ପରାରେ ଶନିଙ୍କ ପାଇଁ ପିନ୍ଧାଯାଏ, ଭାବ: ପରିଶ୍ରମରେ ଧୈର୍ଯ୍ୟ। ଏହା ଔଷଧ ନୁହେଁ।' },
    mantra: 'ॐ हुं नमः',
    mantraLocalized: { en: 'Om Hum Namah', hi: 'ॐ हुं नमः', or: 'ଓଁ ହୁଂ ନମଃ' }
  },
  Rahu: {
    mukhi: 8,
    name: { en: '8 Mukhi Rudraksha (Ashtamurti Ganesha)', hi: 'अष्टमुखी रुद्राक्ष', or: 'ଅଷ୍ଟମୁଖୀ ରୁଦ୍ରାକ୍ଷ' },
    deity: { en: 'Lord Ganesha', hi: 'भगवान श्री गणेश', or: 'ଶ୍ରୀ ସିଦ୍ଧିଦାତା ଗଣେଶ' },
    rulingPlanet: 'Rahu',
    benefits: { en: 'By tradition worn for Rahu, with a prayer for removal of obstacles. It is not a medicine.', hi: 'परंपरा में राहु के लिए पहना जाता है, भाव: विघ्न दूर होने। यह दवा नहीं है।', or: 'ପରମ୍ପରାରେ ରାହୁଙ୍କ ପାଇଁ ପିନ୍ଧାଯାଏ, ଭାବ: ବିଘ୍ନ ଦୂର ହେବା। ଏହା ଔଷଧ ନୁହେଁ।' },
    mantra: 'ॐ हुं नमः',
    mantraLocalized: { en: 'Om Hum Namah', hi: 'ॐ हुं नमः', or: 'ଓଁ ହୁଂ ନମଃ' }
  },
  Ketu: {
    mukhi: 9,
    name: { en: '9 Mukhi Rudraksha (Navadurga)', hi: 'नवमुखी रुद्राक्ष', or: 'ନବମୁଖୀ ରୁଦ୍ରାକ୍ଷ' },
    deity: { en: 'Goddess Durga', hi: 'माँ नवदुर्गा', or: 'ମା’ ନବଦୁର୍ଗା' },
    rulingPlanet: 'Ketu',
    benefits: { en: 'By tradition worn for Ketu, with a prayer for fearlessness. It is not a medicine.', hi: 'परंपरा में केतु के लिए पहना जाता है, भाव: निर्भयता। यह दवा नहीं है।', or: 'ପରମ୍ପରାରେ କେତୁଙ୍କ ପାଇଁ ପିନ୍ଧାଯାଏ, ଭାବ: ନିର୍ଭୟତା। ଏହା ଔଷଧ ନୁହେଁ।' },
    mantra: 'ॐ ह्रीं हुं नमः',
    mantraLocalized: { en: 'Om Hreem Hum Namah', hi: 'ॐ ह्रीं हुं नमः', or: 'ଓଁ ହ୍ରୀଂ ହୁଂ ନମଃ' }
  }
};

const DAANA_BY_PLANET: Record<PlanetName, { item: { en: string; hi: string; or: string }; day: { en: string; hi: string; or: string }; target: { en: string; hi: string; or: string } }> = {
  Surya: {
    item: { en: 'Offer water to rising Sun and donate wheat or jaggery', hi: 'उदय सूर्य को अर्घ्य दें एवं गेहूँ-गुड़ दान करें', or: 'ଉଦିତ ସୂର୍ଯ୍ୟଙ୍କୁ ଅର୍ଘ୍ୟ ଅର୍ପଣ ଓ ଗହମ-ଗୁଡ଼ ଦାନ କରନ୍ତୁ' },
    day: { en: 'Sunday', hi: 'रविवार', or: 'ରବିବାର' },
    target: { en: 'For the Sun', hi: 'सूर्य के लिए', or: 'ସୂର୍ଯ୍ୟଙ୍କ ପାଇଁ' }
  },
  Chandra: {
    item: { en: 'Donate white rice, milk, or silver in serene devotion', hi: 'सोमवार को चावल, दूध या सफेद वस्त्र दान करें', or: 'ସୋମବାର ଦିନ ଅରୁଆ ଚାଉଳ, କ୍ଷୀର ବା ଧଳା ବସ୍ତ୍ର ଦାନ କରନ୍ତୁ' },
    day: { en: 'Monday', hi: 'सोमवार', or: 'ସୋମବାର' },
    target: { en: 'For the Moon', hi: 'चंद्र के लिए', or: 'ଚନ୍ଦ୍ରଙ୍କ ପାଇଁ' }
  },
  Mangala: {
    item: { en: 'Donate red masoor dal or recite Hanuman Chalisa', hi: 'मसूर दाल दान करें एवं हनुमान चालीसा का पाठ करें', or: 'ମସୁର ଡାଲି ଦାନ ଓ ହନୁମାନ ଚାଳିଶା ପାଠ କରନ୍ତୁ' },
    day: { en: 'Tuesday', hi: 'मंगलवार', or: 'ମଙ୍ଗଳବାର' },
    target: { en: 'For Mars', hi: 'मंगल के लिए', or: 'ମଙ୍ଗଳଙ୍କ ପାଇଁ' }
  },
  Budha: {
    item: { en: 'Feed green grass or spinach to cows', hi: 'गौमाता को हरा चारा या पालक खिलाएं', or: 'ଗୋମାତାଙ୍କୁ ସବୁଜ ଘାସ ବା ପାଳଙ୍ଗ ଖୁଆନ୍ତୁ' },
    day: { en: 'Wednesday', hi: 'बुधवार', or: 'ବୁଧବାର' },
    target: { en: 'For Mercury', hi: 'बुध के लिए', or: 'ବୁଧଙ୍କ ପାଇଁ' }
  },
  Guru: {
    item: { en: 'Offer yellow gram dal, turmeric, and honour teachers/elders', hi: 'चने की दाल, हल्दी दान करें एवं गुरुजनों का सम्मान करें', or: 'ବୁଟ ଡାଲି, ହଳଦୀ ଦାନ ଓ ଗୁରୁଜନଙ୍କ ସେବା କରନ୍ତୁ' },
    day: { en: 'Thursday', hi: 'गुरुवार', or: 'ଗୁରୁବାର' },
    target: { en: 'For Jupiter', hi: 'गुरु के लिए', or: 'ଗୁରୁଙ୍କ ପାଇଁ' }
  },
  Shukra: {
    item: { en: 'Donate white sweets, curd, or fragrant flowers to the needy', hi: 'श्वेत मिष्ठान्न, दही या सुगंधित पुष्प अर्पित करें', or: 'ଧଳା ମିଷ୍ଟାନ୍ନ, ଦହି ବା ସୁଗନ୍ଧିତ ପୁଷ୍ପ ଅର୍ପଣ କରନ୍ତୁ' },
    day: { en: 'Friday', hi: 'शुक्रवार', or: 'ଶୁକ୍ରବାର' },
    target: { en: 'For Venus', hi: 'शुक्र के लिए', or: 'ଶୁକ୍ରଙ୍କ ପାଇଁ' }
  },
  Shani: {
    item: { en: 'Offer black sesame seeds and light a sesame/mustard lamp', hi: 'काले तिल दान करें व सरसों के तेल का दीप जलाएं', or: 'କଳା ରାଶି ଦାନ ଓ ସୋରିଷ ତେଲ ଦୀପ ପ୍ରଜ୍ଜ୍ୱଳନ କରନ୍ତୁ' },
    day: { en: 'Saturday', hi: 'शनिवार', or: 'ଶନିବାର' },
    target: { en: 'For Saturn', hi: 'शनि के लिए', or: 'ଶନିଙ୍କ ପାଇଁ' }
  },
  Rahu: {
    item: { en: 'Donate dark blankets or feed birds with multi-grain seeds', hi: 'पक्षियों को सतनाजा डालें या कंबल दान करें', or: 'ପକ୍ଷୀମାନଙ୍କୁ ସପ୍ତଧାନ୍ୟ ବା ଅସହାୟଙ୍କୁ କମ୍ବଳ ଦାନ କରନ୍ତୁ' },
    day: { en: 'Saturday Night', hi: 'शनिवार सायं', or: 'ଶନିବାର ସନ୍ଧ୍ୟା' },
    target: { en: 'For Rahu', hi: 'राहु के लिए', or: 'ରାହୁଙ୍କ ପାଇଁ' }
  },
  Ketu: {
    item: { en: 'Feed stray dogs lovingly and offer coconut at Lord Ganesha temple', hi: 'श्वान को भोजन कराएं व श्री गणेश को नारियल अर्पित करें', or: 'ଶ୍ରୀ ଗଣେଶଙ୍କ ନିକଟରେ ନଡ଼ିଆ ଅର୍ପଣ ଓ ପ୍ରାଣୀ ସେବା କରନ୍ତୁ' },
    day: { en: 'Tuesday Night', hi: 'मंगलवार सायं', or: 'ମଙ୍ଗଳବାର ସନ୍ଧ୍ୟା' },
    target: { en: 'For Ketu', hi: 'केतु के लिए', or: 'କେତୁଙ୍କ ପାଇଁ' }
  }
};

/** How the three planets of the Rudraksha and the gifts are picked (`priorityPlanets` below). */
export const SUPPORT_RULE: { en: string; hi: string; or: string } = {
  en: 'Three planets are taken in this order: Rahu for Kala Sarpa, Saturn for Sade Sati or Dhaiya, Mars for Manglik; then debilitated or combust planets; then those with the least Shadbala for what they need.',
  hi: 'तीन ग्रह इस क्रम से लिए गए हैं: कालसर्प में राहु, साढ़ेसाती या ढैया में शनि, मांगलिक में मंगल; फिर नीच या अस्त ग्रह; फिर वे जिनका षड्बल ज़रूरत के मुकाबले सबसे कम है।',
  or: 'ତିନି ଗ୍ରହ ଏହି କ୍ରମରେ ନିଆଯାଇଛି: କାଳସର୍ପରେ ରାହୁ, ସାଢ଼େସାତୀ ବା ଢାୟାରେ ଶନି, ମାଙ୍ଗଳିକରେ ମଙ୍ଗଳ; ତା’ପରେ ନୀଚ ବା ଅସ୍ତ ଗ୍ରହ; ତା’ପରେ ଯାହାର ଷଡ଼ବଳ ଆବଶ୍ୟକତା ତୁଳନାରେ ସବୁଠୁ କମ୍।',
};

export function calculateVedicRemedies(
  ascSignIndex: number,
  planets: Record<PlanetName, PlanetPosition>,
  shadbala?: ShadbalaSummary,
  kalaSarpa?: KalaSarpaInfo,
  manglik?: ManglikInfo,
  sadeSati?: SadeSatiInfo,
  isOdishaRegion: boolean = true
): VedicRemediesData {
  const lagnaLord = RASHI_LORDS[ZODIAC_SIGNS[ascSignIndex]]; // Life Gem (1st Lord)
  const h9SignIdx = (ascSignIndex + 8) % 12;
  const h9Lord = RASHI_LORDS[ZODIAC_SIGNS[h9SignIdx]]; // Lucky Gem (9th Lord)
  const h5SignIdx = (ascSignIndex + 4) % 12;
  const h5Lord = RASHI_LORDS[ZODIAC_SIGNS[h5SignIdx]]; // Benefic Gem (5th Lord)

  // Check if a Trikona lord also co-rules 6th, 8th, or 12th house OR sits in 6/8/12 or Debilitation
  const dusthanaHouses = [6, 8, 12];
  const h6Lord = RASHI_LORDS[ZODIAC_SIGNS[(ascSignIndex + 5) % 12]];
  const h8Lord = RASHI_LORDS[ZODIAC_SIGNS[(ascSignIndex + 7) % 12]];
  const h12Lord = RASHI_LORDS[ZODIAC_SIGNS[(ascSignIndex + 11) % 12]];

  const buildSafeGem = (
    type: GemstoneRecommendation['type'],
    typeName: { en: string; hi: string; or: string },
    lord: PlanetName,
    baseBenefits: { en: string; hi: string; or: string }
  ): GemstoneRecommendation => {
    const pos = planets[lord];
    const inDusthana = pos ? dusthanaHouses.includes(pos.house) : false;
    const isDebil = pos?.dignity === 'Debilitated';
    const coRulesDusthana =
      type !== 'Life' && (lord === h6Lord || lord === h8Lord || (lord === h12Lord && lord !== lagnaLord));
    const needsTrialOrMantra = inDusthana || isDebil || coRulesDusthana;
    const pEn = getLocalizedPlanet(lord, 'en');
    const pHi = getLocalizedPlanet(lord, 'hi');
    const pOr = getLocalizedPlanet(lord, 'or');
    const h = (l: 'en' | 'hi' | 'or') => (pos ? formatHouseOrdinal(pos.house, l) : '');
    // The house among the 6th, 8th and 12th that this lord rules besides its Trikona
    const alsoRules = coRulesDusthana ? (lord === h6Lord ? 6 : lord === h8Lord ? 8 : 12) : 0;
    const why = {
      en: [inDusthana && `is in the ${h('en')} house`, isDebil && 'is debilitated', alsoRules && `also rules the ${formatHouseOrdinal(alsoRules, 'en')} house`].filter(Boolean).join(' and '),
      hi: [inDusthana && `${h('hi')} भाव में हैं`, isDebil && 'नीच राशि में हैं', alsoRules && `${formatHouseOrdinal(alsoRules, 'hi')} भाव के भी स्वामी हैं`].filter(Boolean).join(' और '),
      or: [inDusthana && `${h('or')} ଭାବରେ ଅଛନ୍ତି`, isDebil && 'ନୀଚ ରାଶିରେ ଅଛନ୍ତି', alsoRules && `${formatHouseOrdinal(alsoRules, 'or')} ଭାବର ମଧ୍ୟ ସ୍ୱାମୀ`].filter(Boolean).join(' ଓ '),
    };

    const safetyNote = needsTrialOrMantra
      ? {
          en: `${pEn} ${why.en}: by tradition this gem is worn only on the advice of an astrologer you trust; mantra is the usual choice.`,
          hi: `${pHi} ${why.hi}: परंपरा में यह रत्न केवल अपने भरोसे के ज्योतिषी की सलाह से पहनते हैं; मंत्र जप सामान्य विकल्प है।`,
          or: `${pOr} ${why.or}: ପରମ୍ପରାରେ ଏହି ରତ୍ନ କେବଳ ନିଜ ଭରସାର ଜ୍ୟୋତିଷଙ୍କ ପରାମର୍ଶରେ ପିନ୍ଧନ୍ତି; ମନ୍ତ୍ର ଜପ ସାଧାରଣ ବିକଳ୍ପ।`,
        }
      : {
          en: `${pEn} is in the ${h('en')} house, outside the 6th, 8th and 12th: by tradition this gem suits you.`,
          hi: `${pHi} ${h('hi')} भाव में हैं, 6, 8 और 12 भाव से बाहर: परंपरा में यह रत्न आपके लिए शुभ माना जाता है।`,
          or: `${pOr} ${h('or')} ଭାବରେ ଅଛନ୍ତି, 6, 8 ଓ 12 ଭାବ ବାହାରେ: ପରମ୍ପରାରେ ଏହି ରତ୍ନ ଆପଣଙ୍କ ପାଇଁ ଶୁଭ ମାନାଯାଏ।`,
        };

    return {
      type,
      typeName,
      gemstone: GEMSTONE_CATALOG[lord].gem,
      rulingPlanet: lord,
      metal: GEMSTONE_CATALOG[lord].metal,
      finger: GEMSTONE_CATALOG[lord].finger,
      mantra: GEMSTONE_CATALOG[lord].mantra,
      mantraLocalized: GEMSTONE_CATALOG[lord].mantraLocalized,
      dayToWear: GEMSTONE_CATALOG[lord].day,
      benefits: baseBenefits,
      wearingMode: needsTrialOrMantra ? 'trial_or_mantra' : 'ring',
      safetyNote,
    };
  };

  const gemstones: GemstoneRecommendation[] = [
    buildSafeGem(
      'Life',
      { en: 'Life Stone (Jivana Ratna, gem of the Lagna lord)', hi: 'जीवन रत्न (लग्नेश का रत्न)', or: 'ଜୀବନ ରତ୍ନ (ଲଗ୍ନେଶଙ୍କ ରତ୍ନ)' },
      lagnaLord,
      { en: 'By tradition worn for self-confidence and vigour. It is not a medicine.', hi: 'परंपरा में आत्मबल और ओज के लिए पहना जाता है। यह दवा नहीं है।', or: 'ପରମ୍ପରାରେ ଆତ୍ମବଳ ଓ ତେଜ ପାଇଁ ପିନ୍ଧାଯାଏ। ଏହା ଔଷଧ ନୁହେଁ।' }
    ),
    buildSafeGem(
      'Lucky',
      { en: 'Bhagya Ratna (gem of the 9th lord)', hi: 'भाग्य रत्न (नवमेश का रत्न)', or: 'ଭାଗ୍ୟ ରତ୍ନ (ନବମେଶଙ୍କ ରତ୍ନ)' },
      h9Lord,
      { en: 'Gem of the 9th lord: by tradition worn for fortune and grace.', hi: 'नवमेश का रत्न: परंपरा में भाग्य और कृपा के लिए पहना जाता है।', or: 'ନବମେଶଙ୍କ ରତ୍ନ: ପରମ୍ପରାରେ ଭାଗ୍ୟ ଓ କୃପା ପାଇଁ ପିନ୍ଧାଯାଏ।' }
    ),
    buildSafeGem(
      'Benefic',
      { en: 'Punya Ratna (gem of the 5th lord)', hi: 'पुण्य रत्न (पंचमेश का रत्न)', or: 'ପୁଣ୍ୟ ରତ୍ନ (ପଞ୍ଚମେଶଙ୍କ ରତ୍ନ)' },
      h5Lord,
      { en: 'Gem of the 5th lord: by tradition worn for learning and children.', hi: 'पंचमेश का रत्न: परंपरा में विद्या और संतान सुख के लिए पहना जाता है।', or: 'ପଞ୍ଚମେଶଙ୍କ ରତ୍ନ: ପରମ୍ପରାରେ ବିଦ୍ୟା ଓ ସନ୍ତାନ ସୁଖ ପାଇଁ ପିନ୍ଧାଯାଏ।' }
    ),
  ];

  // Dynamically prioritize planets needing support from this native's chart
  const priorityPlanets: PlanetName[] = [];
  const pushUnique = (p: PlanetName) => {
    if (!priorityPlanets.includes(p)) priorityPlanets.push(p);
  };

  if (kalaSarpa?.hasDosha && !kalaSarpa.isCancelled) pushUnique('Rahu');
  if (sadeSati?.isActive || sadeSati?.isAshtamaShani || sadeSati?.isKantakaShani) pushUnique('Shani');
  if (manglik?.isManglik) pushUnique('Mangala');

  // Add debilitated / combust natal planets
  (Object.values(planets) as PlanetPosition[]).forEach(p => {
    if (p.dignity === 'Debilitated' || p.isCombust) pushUnique(p.planet);
  });

  // Sort 7 main planets by lowest Shadbala strengthPercentage
  if (shadbala?.planets) {
    const sortedWeakest = Object.values(shadbala.planets)
      .sort((a, b) => a.strengthPercentage - b.strengthPercentage)
      .map(s => s.planet);
    sortedWeakest.forEach(pushUnique);
  }

  // Fallback fill with chart lords
  [lagnaLord, h9Lord, 'Guru' as PlanetName, 'Shani' as PlanetName, 'Rahu' as PlanetName].forEach(pushUnique);

  const rudrakshas: RudrakshaRecommendation[] = priorityPlanets
    .slice(0, 3)
    .map(p => RUDRAKSHA_BY_PLANET[p]);

  const daanaRemedies = priorityPlanets
    .slice(0, 3)
    .map(p => DAANA_BY_PLANET[p]);

  // Dynamic Sri Jagannath Besha tied to natal Moon/Lagna & weakest planet resonance
  const BESHA_BY_ELEMENT = [
    {
      besha: 'ସୁନା ବେଶ (ରାଜାଧିରାଜ ବେଶ)',
      beshaLocalized: { or: 'ସୁନା ବେଶ (ରାଜାଧିରାଜ ବେଶ)', hi: 'सुना वेश (राजाधिराज वेश)', en: 'Suna Besha (Golden Sovereign Form)' },
      stotra: 'ଶ୍ରୀ ଜଗନ୍ନାଥାଷ୍ଟକମ୍ ଓ ପୁରୁଷ ସୂକ୍ତମ୍',
      stotraLocalized: { or: 'ଶ୍ରୀ ଜଗନ୍ନାଥାଷ୍ଟକମ୍ ଓ ପୁରୁଷ ସୂକ୍ତମ୍', hi: 'श्री जगन्नाथाष्टकम् एवं पुरुष सूक्तम्', en: 'Shri Jagannathashtakam & Purusha Suktam' }
    },
    {
      besha: 'ପଦ୍ମ ବେଶ ଓ ଗଜଉଦ୍ଧାରଣ ବେଶ',
      beshaLocalized: { or: 'ପଦ୍ମ ବେଶ ଓ ଗଜଉଦ୍ଧାରଣ ବେଶ', hi: 'पद्म वेश एवं गजउद्धारण वेश', en: 'Padma Besha & Gaja-Uddharana Besha' },
      stotra: 'ଶ୍ରୀ ବିଷ୍ଣୁ ସହସ୍ରନାମ ଓ ଗଜେନ୍ଦ୍ର ମୋକ୍ଷ',
      stotraLocalized: { or: 'ଶ୍ରୀ ବିଷ୍ଣୁ ସହସ୍ରନାମ ଓ ଗଜେନ୍ଦ୍ର ମୋକ୍ଷ', hi: 'श्री विष्णु सहस्रनाम एवं गजेन्द्र मोक्ष', en: 'Shri Vishnu Sahasranama & Gajendra Moksha' }
    },
    {
      besha: 'ବଣଭୋଜି ଓ କାଳୀୟଦଳନ ବେଶ',
      beshaLocalized: { or: 'ବଣଭୋଜି ଓ କାଳୀୟଦଳନ ବେଶ', hi: 'बनभोजि एवं कालियदलन वेश', en: 'Banabhoji & Kaliya-Dalana Besha' },
      stotra: 'ଶ୍ରୀ ଜଗନ୍ନାଥାଷ୍ଟକମ୍ ଓ ମଧୁରାଷ୍ଟକମ୍',
      stotraLocalized: { or: 'ଶ୍ରୀ ଜଗନ୍ନାଥାଷ୍ଟକମ୍ ଓ ମଧୁରାଷ୍ଟକମ୍', hi: 'श्री जगन्नाथाष्टकम् एवं मधुराष्टकम्', en: 'Shri Jagannathashtakam & Madhurashtakam' }
    },
    {
      besha: 'ଚନ୍ଦନ ଲାଗି ଓ ବଡ଼ସିଂହାର ବେଶ',
      beshaLocalized: { or: 'ଚନ୍ଦନ ଲାଗି ଓ ବଡ଼ସିଂହାର ବେଶ', hi: 'चंदन लागी एवं बड़सिंघार वेश', en: 'Chandana Lagi & Badasinghara Besha' },
      stotra: 'ଶ୍ରୀ ଜଗନ୍ନାଥ ସହସ୍ରନାମ ଓ ଶିବ ତାଣ୍ଡବ',
      stotraLocalized: { or: 'ଶ୍ରୀ ଜଗନ୍ନାଥ ସହସ୍ରନାମ ଓ ଶିବ ତାଣ୍ଡବ', hi: 'श्री जगन्नाथ सहस्रनाम एवं शिव तांडव', en: 'Shri Jagannath Sahasranama & Shiva Tandava' }
    }
  ];
  const moonElement = (planets.Chandra?.signIndex ?? ascSignIndex) % 4;
  const jagannathSelection = BESHA_BY_ELEMENT[moonElement] || BESHA_BY_ELEMENT[0];

  // BPHS Ch. 33 Pan-India Ishta Devata Seva (for non-Odisha regions while keeping Srimandir Besha for Odisha)
  const ISHTA_BY_LORD: Record<PlanetName, {
    deity: { or: string; hi: string; en: string };
    stotra: { or: string; hi: string; en: string };
    prasad: { or: string; hi: string; en: string };
  }> = {
    Surya: {
      deity: { or: 'ଶ୍ରୀ ସୂର୍ଯ୍ୟନାରାୟଣ ଓ ଶ୍ରୀରାମ ଆରାଧନା', hi: 'भगवान सूर्यनारायण एवं श्रीराम आराधना', en: 'Lord Suryanarayana & Sri Rama Upasana' },
      stotra: { or: 'ଆଦିତ୍ୟ ହୃଦୟ ସ୍ତୋତ୍ରମ୍', hi: 'आदित्य हृदय स्तोत्रम्', en: 'Aditya Hridaya Stotram' },
      prasad: { or: 'ଗୁଡ଼ ଓ ଗହମ ନୈବେଦ୍ୟ', hi: 'गुड़ व गेहूँ का नैवेद्य', en: 'Jaggery & Wheat Naivedya' },
    },
    Chandra: {
      deity: { or: 'ଭଗବାନ ସୋମନାଥ ଶିବ ଓ ଗୌରୀ ଉପାସନା', hi: 'भगवान सोमनाथ शिव एवं माँ गौरी आराधना', en: 'Lord Somnath Shiva & Gauri Upasana' },
      stotra: { or: 'ଶିବ ପଞ୍ଚାକ୍ଷର ଓ ଚନ୍ଦ୍ରଶେଖରାଷ୍ଟକମ୍', hi: 'शिव पंचाक्षर एवं चंद्रशेखराष्टकम्', en: 'Shiva Panchakshara & Chandrashekharashtakam' },
      prasad: { or: 'କ୍ଷୀର ଓ ମିଶ୍ରି ଭୋଗ', hi: 'खीर एवं मिश्री प्रसाद', en: 'Milk Kheer & Mishri Prasad' },
    },
    Mangala: {
      deity: { or: 'ଶ୍ରୀ ହନୁମାନ ଓ ଶ୍ରୀ କାର୍ତ୍ତିକେୟ ଉପାସନା', hi: 'श्री संकटमोचन हनुमान एवं कार्तिकेय आराधना', en: 'Lord Hanuman & Subramanya Upasana' },
      stotra: { or: 'ହନୁମାନ ଚାଳିଶା ଓ ସୁନ୍ଦରକାଣ୍ଡ', hi: 'हनुमान चालीसा एवं सुंदरकांड पाठ', en: 'Hanuman Chalisa & Sundarakanda' },
      prasad: { or: 'ବୁନ୍ଦି ଲଡ଼ୁ ଓ ଗୁଡ଼-ଚଣା', hi: 'बूंदी लड्डू व गुड़-चना प्रसाद', en: 'Boondi Ladoo & Jaggery-Gram Prasad' },
    },
    Budha: {
      deity: { or: 'ଭଗବାନ ଶ୍ରୀ ବିଷ୍ଣୁ ଓ ବାଳଗୋପାଳ ଆରାଧନା', hi: 'भगवान श्री विष्णु एवं वेदांत नारायण आराधना', en: 'Lord Maha Vishnu & Venkateswara Upasana' },
      stotra: { or: 'ଶ୍ରୀ ବିଷ୍ଣୁ ସହସ୍ରନାମ ସ୍ତୋତ୍ରମ୍', hi: 'श्री विष्णु सहस्रनाम स्तोत्रम्', en: 'Sri Vishnu Sahasranama Stotram' },
      prasad: { or: 'ତୁଳସୀ ଦଳ ଓ ମୁଗ ମିଷ୍ଟାନ୍ନ', hi: 'तुलसी दल एवं मूंग मिष्ठान्न', en: 'Tulsi Leaves & Green Gram Sweet Prasad' },
    },
    Guru: {
      deity: { or: 'ଶ୍ରୀ ଦକ୍ଷିଣାମୂର୍ତ୍ତି ଓ ବୃହସ୍ପତି ଉପାସନା', hi: 'भगवान दक्षिणामूर्ति शिव एवं श्रीहरि आराधना', en: 'Lord Dakshinamurti & Sri Hari Upasana' },
      stotra: { or: 'ଗୁରୁ ଅଷ୍ଟକମ୍ ଓ ବିଷ୍ଣୁ ସହସ୍ରନାମ', hi: 'गुरु अष्टकम् एवं विष्णु सहस्रनाम', en: 'Guru Ashtakam & Vishnu Sahasranama' },
      prasad: { or: 'ବେସନ ଲଡ଼ୁ ଓ କେଶର ଭୋଗ', hi: 'बेसन लड्डू एवं केसर चना प्रसाद', en: 'Besan Ladoo & Saffron Gram Prasad' },
    },
    Shukra: {
      deity: { or: 'ମା’ ମହାଲକ୍ଷ୍ମୀ ଓ ଲଳିତା ତ୍ରିପୁରସୁନ୍ଦରୀ', hi: 'माँ महालक्ष्मी एवं ललिता त्रिपुरसुंदरी आराधना', en: 'Goddess Mahalakshmi & Lalita Upasana' },
      stotra: { or: 'ଶ୍ରୀ ସୂକ୍ତମ୍ ଓ କନକଧାରା ସ୍ତୋତ୍ରମ୍', hi: 'श्री सूक्तम् एवं कनकधारा स्तोत्रम्', en: 'Sri Suktam & Kanakadhara Stotram' },
      prasad: { or: 'କ୍ଷୀରି ଓ ପଦ୍ମ ପୁଷ୍ପ ଅର୍ପଣ', hi: 'मखाने की खीर व श्वेत मिष्ठान्न', en: 'Lotus Flowers & Sweet Kheer Prasad' },
    },
    Shani: {
      deity: { or: 'ଶ୍ରୀ ଶନିଦେବ ଓ କାଳଭୈରବ ଉପାସନା', hi: 'भगवान शनिदेव एवं संकटमोचन हनुमान आराधना', en: 'Lord Shani Deva & Hanuman Upasana' },
      stotra: { or: 'ଦଶରଥ କୃତ ଶନି ସ୍ତୋତ୍ରମ୍', hi: 'दशरथ कृत शनि स्तोत्रम् एवं हनुमान चालीसा', en: 'Dasharatha Shani Stotram & Hanuman Chalisa' },
      prasad: { or: 'କଳା ରାଶି ଓ ଗୁଡ଼ ନୈବେଦ୍ୟ', hi: 'काले तिल व गुड़ का नैवेद्य', en: 'Black Sesame & Jaggery Offering' },
    },
    Rahu: {
      deity: { or: 'ମା’ ଦୁର୍ଗା ଓ ଭଗବାନ କାଳଭୈରବ', hi: 'माँ दुर्गा एवं भगवान कालभैरव आराधना', en: 'Goddess Durga & Kalabhairava Upasana' },
      stotra: { or: 'ଦୁର୍ଗା ସପ୍ତଶତୀ କବଚମ୍', hi: 'दुर्गा कवच एवं राहु शांति मंत्र', en: 'Devi Kavacham & Durga Stotra' },
      prasad: { or: 'ନଡ଼ିଆ ଓ ପଞ୍ଚମେୱା ଅର୍ପଣ', hi: 'नारियल एवं पंचमेवा अर्पण', en: 'Coconut & Panchamrita Offering' },
    },
    Ketu: {
      deity: { or: 'ଶ୍ରୀ ସିଦ୍ଧିବିନାୟକ ଗଣେଶ ଆରାଧନା', hi: 'श्री सिद्धिविनायक गणेश आराधना', en: 'Lord Siddhivinayaka Ganesha Upasana' },
      stotra: { or: 'ସଂକଟନାଶନ ଗଣେଶ ସ୍ତୋତ୍ରମ୍', hi: 'संकटनाशन गणेश स्तोत्रम्', en: 'Sankatanashana Ganesha Stotram' },
      prasad: { or: 'ମୋଦକ ଓ ଦୂର୍ବା ଅର୍ପଣ', hi: 'मोदक एवं दूर्वा अर्पण', en: 'Modaka & Durva Grass Offering' },
    },
  };
  const panIndiaIshta = ISHTA_BY_LORD[h5Lord] || ISHTA_BY_LORD[lagnaLord] || ISHTA_BY_LORD.Guru;

  return {
    gemstones,
    rudrakshas,
    jagannathRemedy: isOdishaRegion
      ? {
          besha: jagannathSelection.besha,
          beshaLocalized: jagannathSelection.beshaLocalized,
          stotra: jagannathSelection.stotra,
          stotraLocalized: jagannathSelection.stotraLocalized,
          prasad: 'ନିର୍ମାଲ୍ୟ ଓ କୈବଲ୍ୟ ସେବନ',
          prasadLocalized: {
            en: 'Nirmalya & Kaivalya Mahaprasad',
            hi: 'निर्माल्य एवं कैवल्य महाप्रसाद',
            or: 'ନିର୍ମାଲ୍ୟ ଓ କୈବଲ୍ୟ ସେବନ',
          },
          guidance: {
            en: `Meditate on Mahaprabhu (${getLocalizedPlanet(lagnaLord, 'en')} Lagna lord) and light a ghee lamp facing Northeast while chanting Jagannathashtakam.`,
            hi: `महाप्रभु श्री जगन्नाथ (लग्नेश ${getLocalizedPlanet(lagnaLord, 'hi')}) का ध्यान करते हुए ईशान कोण में घी का दीपक जलाकर श्री जगन्नाथाष्टकम् का पाठ करें।`,
            or: `ମହାପ୍ରଭୁ ଶ୍ରୀଜଗନ୍ନାଥ (ଲଗ୍ନେଶ ${getLocalizedPlanet(lagnaLord, 'or')})ଙ୍କୁ ସ୍ମରଣ କରି ଈଶାନ୍ୟ କୋଣରେ ଘୃତ ଦୀପ ଜାଳି ଶ୍ରୀଜଗନ୍ନାଥାଷ୍ଟକମ୍ ପାଠ କରନ୍ତୁ।`,
          },
        }
      : {
          besha: panIndiaIshta.deity.or,
          beshaLocalized: panIndiaIshta.deity,
          stotra: panIndiaIshta.stotra.or,
          stotraLocalized: panIndiaIshta.stotra,
          prasad: panIndiaIshta.prasad.or,
          prasadLocalized: panIndiaIshta.prasad,
          guidance: {
            en: `The lord of your 5th house is ${getLocalizedPlanet(h5Lord, 'en')}; tradition joins this planet with ${panIndiaIshta.deity.en}. The custom: a ghee lamp in the morning and ${panIndiaIshta.stotra.en}.`,
            hi: `आपके पंचम भाव के स्वामी ${getLocalizedPlanet(h5Lord, 'hi')} हैं; परंपरा इस ग्रह को ${panIndiaIshta.deity.hi} से जोड़ती है। रीति: सुबह घी का दीपक और ${panIndiaIshta.stotra.hi} का पाठ।`,
            or: `ଆପଣଙ୍କ ପଞ୍ଚମ ଭାବର ସ୍ୱାମୀ ${getLocalizedPlanet(h5Lord, 'or')}; ପରମ୍ପରା ଏହି ଗ୍ରହକୁ ${panIndiaIshta.deity.or} ସହ ଯୋଡ଼େ। ରୀତି: ସକାଳେ ଘୃତ ଦୀପ ଓ ${panIndiaIshta.stotra.or} ପାଠ।`,
          },
        },
    daanaRemedies
  };
}

// Classical Vedic Gochara (Phaladeepika Ch. 26) favourable houses counted from Natal Moon
const GOCHARA_FAVOURABLE_FROM_MOON: Record<PlanetName, number[]> = {
  Surya:   [3, 6, 10, 11],
  Chandra: [1, 3, 6, 7, 10, 11],
  Mangala: [3, 6, 11],
  Budha:   [2, 4, 6, 8, 10, 11],
  Guru:    [2, 5, 7, 9, 11],
  Shukra:  [1, 2, 3, 4, 5, 8, 9, 11, 12],
  Shani:   [3, 6, 11],
  Rahu:    [3, 6, 11],
  Ketu:    [3, 6, 11],
};

export function calculateLiveGochara(
  birthDateUTC: Date,
  ascendantSignIndex: number,
  natalMoonSignIndex: number,
  sarvashtakavarga: number[],
  timezoneOffsetHours: number = 5.5
): GocharaData {
  const now = new Date();
  const rawTransit = calculatePlanetaryPositions(now);

  const transitPlanetsList: { name: PlanetName; long: number }[] = [
    { name: 'Surya', long: rawTransit.sun },
    { name: 'Chandra', long: rawTransit.moon },
    { name: 'Mangala', long: rawTransit.mars },
    { name: 'Budha', long: rawTransit.mercury },
    { name: 'Guru', long: rawTransit.jupiter },
    { name: 'Shukra', long: rawTransit.venus },
    { name: 'Shani', long: rawTransit.saturn },
    { name: 'Rahu', long: rawTransit.rahu },
    { name: 'Ketu', long: rawTransit.ketu }
  ];

  const planetsRecord: Partial<Record<PlanetName, GocharaTransitPlanet>> = {};

  for (const p of transitPlanetsList) {
    const normLong = ((p.long % 360) + 360) % 360;
    const signIndex = Math.floor(normLong / 30) % 12;
    const sign = ZODIAC_SIGNS[signIndex];
    const degreeInSign = Math.min(29.99, Math.round((normLong % 30) * 100) / 100);
    const houseFromLagna = ((signIndex - ascendantSignIndex + 12) % 12) + 1;
    const houseFromMoon = ((signIndex - natalMoonSignIndex + 12) % 12) + 1;
    // Note: Ashtakavarga array is strictly indexed 0..11 by zodiac signIndex (Mesha=0..Meena=11)
    const savPoints = sarvashtakavarga[signIndex] ?? 28;
    const isMoonHouseGood = GOCHARA_FAVOURABLE_FROM_MOON[p.name].includes(houseFromMoon);
    const isCriticalShaniTest = p.name === 'Shani' && [12, 1, 2, 4, 8].includes(houseFromMoon);
    const isAshtamaChandra = p.name === 'Chandra' && houseFromMoon === 8;

    let transitEffect: 'Auspicious' | 'Neutral' | 'Inauspicious' = 'Neutral';
    // GOCHARA_RULE (traditionWords.ts) says this on screen: good place and at least the average of
    // 28 bindus = good; neither = caution; one of the two = middling. Sade Sati, Dhaiya and Ashtama Chandra: caution.
    if (isCriticalShaniTest || isAshtamaChandra) transitEffect = 'Inauspicious';
    else if (isMoonHouseGood && savPoints >= 28) transitEffect = 'Auspicious';
    else if (!isMoonHouseGood && savPoints < 28) transitEffect = 'Inauspicious';

    const EFFECT_LOCAL: Record<'Auspicious' | 'Neutral' | 'Inauspicious', { en: string; hi: string; or: string }> = {
      Auspicious:   { en: 'Auspicious',   hi: 'शुभ',     or: 'ଶୁଭ' },
      Neutral:      { en: 'Middling',     hi: 'मध्यम',   or: 'ମଧ୍ୟମ' },
      Inauspicious: { en: 'Caution',      hi: 'सतर्क',   or: 'ସତର୍କ' }
    };

    planetsRecord[p.name] = {
      planet: p.name,
      sign,
      signIndex,
      degreeInSign,
      houseFromLagna,
      houseFromMoon,
      isRetrograde: p.name === 'Rahu' || p.name === 'Ketu'
        ? true
        : ((rawTransit.isRetrograde as any)?.[{ Surya: 'sun', Chandra: 'moon', Mangala: 'mars', Budha: 'mercury', Guru: 'jupiter', Shukra: 'venus', Shani: 'saturn' }[p.name as 'Surya' | 'Chandra' | 'Mangala' | 'Budha' | 'Guru' | 'Shukra' | 'Shani']] ?? false),
      savPointsInHouse: savPoints,
      transitEffect,
      description: {
        en: `Transiting ${getLocalizedSign(sign, 'en')} (${degreeInSign}°): ${formatHouseOrdinal(houseFromLagna, 'en')} from Lagna, ${formatHouseOrdinal(houseFromMoon, 'en')} from Moon, ${savPoints} SAV bindus → ${EFFECT_LOCAL[transitEffect].en}.`,
        hi: `${getLocalizedSign(sign, 'hi')} में गोचर (${degreeInSign}°): लग्न से ${formatHouseOrdinal(houseFromLagna, 'hi')}, चंद्र से ${formatHouseOrdinal(houseFromMoon, 'hi')}, ${savPoints} बिंदु → ${EFFECT_LOCAL[transitEffect].hi}।`,
        or: `${getLocalizedSign(sign, 'or')}ରେ ଗୋଚର (${degreeInSign}°): ଲଗ୍ନରୁ ${formatHouseOrdinal(houseFromLagna, 'or')}, ଚନ୍ଦ୍ରରୁ ${formatHouseOrdinal(houseFromMoon, 'or')}, ${savPoints} ବିନ୍ଦୁ → ${EFFECT_LOCAL[transitEffect].or}।`
      }
    };
  }

  // REAL Sade Sati from true transit Saturn (same calculation as yoga engine)
  const saturnNow = ((rawTransit.saturn % 360) + 360) % 360;
  const saturnSignIdx = Math.floor(saturnNow / 30) % 12;
  const saturnSign = ZODIAC_SIGNS[saturnSignIdx];
  const diffSat = ((saturnSignIdx - natalMoonSignIndex + 12) % 12);
  const phase: SadeSatiInfo['phase'] = diffSat === 11 ? 'Rising (12th)' : diffSat === 0 ? 'Peak (Janma)' : diffSat === 1 ? 'Setting (2nd)' : 'Not Active';
  const PHASE_LOCAL: Record<SadeSatiInfo['phase'], { hi: string; or: string }> = {
    'Rising (12th)': { hi: 'आरंभ चरण (१२वां भाव)', or: 'ଆରମ୍ଭ ପର୍ଯ୍ୟାୟ (୧୨ଶ ଭାବ)' },
    'Peak (Janma)':  { hi: 'शिखर चरण (जन्म राशि)', or: 'ଶିଖର ପର୍ଯ୍ୟାୟ (ଜନ୍ମ ରାଶି)' },
    'Setting (2nd)': { hi: 'अंतिम चरण (२रा भाव)',  or: 'ଉତ୍ତରଣ ପର୍ଯ୍ୟାୟ (୨ୟ ଭାବ)' },
    'Not Active':    { hi: 'निष्क्रिय',              or: 'ବର୍ତ୍ତମାନ ସାଢ଼େସାତୀ ଚାଲୁନାହିଁ' }
  };
  const sadeSati: SadeSatiInfo = {
    isActive: phase !== 'Not Active',
    phase,
    phaseOr: PHASE_LOCAL[phase].or,
    phaseLocalized: { en: phase, hi: PHASE_LOCAL[phase].hi, or: PHASE_LOCAL[phase].or },
    saturnCurrentSign: saturnSign,
    saturnDegree: Math.round((saturnNow % 30) * 100) / 100,
    moonSign: ZODIAC_SIGNS[natalMoonSignIndex],
    isKantakaShani: [3, 7].includes(diffSat),
    isAshtamaShani: diffSat === 7,
    description: phase !== 'Not Active'
      ? {
          en: `Sade Sati ${phase}: Saturn is in ${getLocalizedSign(saturnSign, 'en')}. By tradition a time for patience, labour and service.`,
          hi: `साढ़ेसाती (${PHASE_LOCAL[phase].hi}): शनि ${getLocalizedSign(saturnSign, 'hi')} में हैं। परंपरा में यह धैर्य, परिश्रम और सेवा का समय कहा गया है।`,
          or: `ସାଢ଼େସାତୀ (${PHASE_LOCAL[phase].or}): ଶନି ${getLocalizedSign(saturnSign, 'or')}ରେ ଅଛନ୍ତି। ପରମ୍ପରାରେ ଏହାକୁ ଧୈର୍ଯ୍ୟ, ପରିଶ୍ରମ ଓ ସେବାର ସମୟ କୁହାଯାଏ।`
        }
      : {
          en: `Saturn is in ${getLocalizedSign(saturnSign, 'en')}, the ${formatHouseOrdinal(diffSat + 1, 'en')} from your birth Moon: Sade Sati is not running${[3, 7].includes(diffSat) ? '; this is the place of Dhaiya' : ''}.`,
          hi: `शनि ${getLocalizedSign(saturnSign, 'hi')} में हैं, आपके जन्म चंद्र से ${formatHouseOrdinal(diffSat + 1, 'hi')} स्थान: साढ़ेसाती नहीं चल रही${[3, 7].includes(diffSat) ? '; यह ढैया का स्थान है' : ''}।`,
          or: `ଶନି ${getLocalizedSign(saturnSign, 'or')}ରେ ଅଛନ୍ତି, ଆପଣଙ୍କ ଜନ୍ମ ଚନ୍ଦ୍ରଠାରୁ ${formatHouseOrdinal(diffSat + 1, 'or')} ସ୍ଥାନ: ସାଢ଼େସାତୀ ଚାଲୁନାହିଁ${[3, 7].includes(diffSat) ? '; ଏହା ଢାୟାର ସ୍ଥାନ' : ''}।`,
        },
    remedy: { en: 'The worship named for it by tradition: an oil lamp on Saturday, and the Shani Stotra of Dasharatha.', hi: 'परंपरा में इसके लिए शनिवार को तेल का दीपक और दशरथकृत शनि स्तोत्र कहा गया है।', or: 'ପରମ୍ପରାରେ ଏଥିପାଇଁ ଶନିବାର ତେଲ ଦୀପ ଓ ଦଶରଥକୃତ ଶନି ସ୍ତୋତ୍ର କୁହାଯାଇଛି।' }
  };

  // Civil date in birth/local timezone (never UTC midnight shift)
  const localNow = new Date(now.getTime() + Math.round(timezoneOffsetHours * 3600000));
  const transitDate = `${localNow.getUTCFullYear()}-${String(localNow.getUTCMonth() + 1).padStart(2, '0')}-${String(localNow.getUTCDate()).padStart(2, '0')}`;

  return {
    transitDate,
    planets: planetsRecord as Record<PlanetName, GocharaTransitPlanet>,
    sadeSati
  };
}
