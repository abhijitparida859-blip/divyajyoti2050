import type { StateFestivalContext } from './indianStateFestivals';
import type { DynamicOdiaDayInfo } from './odia_calendar_engine';
import { sagaDawa } from './eastNortheastFestivals';
import { isTibetanDay } from './tibetanCalendar';

export const NORTH_CENTRAL_STATES: readonly string[] = [
  'Rajasthan',
  'Uttar Pradesh',
  'Madhya Pradesh',
  'Bihar',
  'Jharkhand',
  'Chhattisgarh',
  'Delhi',
  'Haryana',
  'Punjab',
  'Chandigarh',
  'Uttarakhand',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Ladakh',
] as const;

export interface StateFestivalHelpers {
  isTithiToday: (targetTithi: number) => boolean;
  isPurnimaToday: () => boolean;
  isAmavasyaToday: () => boolean;
  addFixed: (
    m: number,
    d: number,
    id: string,
    nameOr: string,
    nameHi: string,
    nameEn: string,
    descOr: string,
    descHi: string,
    descEn: string,
    govt: boolean
  ) => void;
}

function inStates(stateEn: string, allowed: readonly string[]): boolean {
  return allowed.includes(stateEn);
}

/**
 * Adds authentic regional festivals, vratas, state foundation days, and gazetted/public
 * holidays for all 14 North & Central India States/UTs without any cross-state leakage.
 */
export function addNorthCentralStateFestivals(
  ctx: StateFestivalContext,
  helpers: StateFestivalHelpers,
  festivals: DynamicOdiaDayInfo['festivals']
): void {
  const { stateEn, lunarMonthId, isAdhikaMasa, isShukla } = ctx;
  if (!inStates(stateEn, NORTH_CENTRAL_STATES)) {
    return;
  }

  const pushUnique = (item: DynamicOdiaDayInfo['festivals'][number]): void => {
    if (!festivals.some((f) => f.id === item.id)) {
      festivals.push(item);
    }
  };

  const { isTithiToday, isPurnimaToday, isAmavasyaToday, addFixed } = helpers;

  // Buddhist festivals of Ladakh: days of the Tibetan calendar, never of a Hindu month (tibetanCalendar.ts).
  // Published: Hemis Tsechu 24 June 2026 and 13 July 2027, Losar 9 December 2026.
  const tibetan = (month: number, day: number) =>
    stateEn === 'Ladakh' && ctx.localYear !== undefined && isTibetanDay({ year: ctx.localYear, month: ctx.localMonth, day: ctx.localDay }, month, day);
  if (tibetan(6, 4)) {
    pushUnique({
      id: 'chokhor_duchen',
      nameOr: 'ଚୋଖୋର ଦୁଚେନ୍ (ଧର୍ମଚକ୍ର ପ୍ରବର୍ତ୍ତନ ଦିବସ)',
      nameHi: 'चोखोर दुचेन (धर्मचक्र प्रवर्तन दिवस)',
      nameEn: 'Chokhor Duchen (Dharmachakra Day)',
      type: 'major',
      descriptionOr: 'ଭଗବାନ ବୁଦ୍ଧଙ୍କ ପ୍ରଥମ ଧର୍ମୋପଦେଶ ସ୍ମରଣରେ ଲଦାଖର ପବିତ୍ର ଚୋଖୋର ଦୁଚେନ୍ ବୌଦ୍ଧ ପର୍ବ।',
      descriptionHi: 'भगवान बुद्ध द्वारा सारनाथ में प्रथम धर्मोपदेश की स्मृति में लद्दाख का पावन बौद्ध पर्व।',
      descriptionEn: 'Sacred Buddhist festival in Ladakh commemorating Lord Buddha First Turning of the Wheel of Dharma.',
      isGovernmentHoliday: false,
    });
  }
  if (tibetan(9, 22)) {
    pushUnique({
      id: 'lhabab_duchen',
      nameOr: 'ଲହାବାବ ଦୁଚେନ୍ (ବୁଦ୍ଧ ଅବତରଣ ଦିବସ)',
      nameHi: 'लहाबाब दुचेन (भगवान बुद्ध अवतरण दिवस)',
      nameEn: 'Lhabab Duchen',
      type: 'major',
      descriptionOr: 'ତୁଷିତ ସ୍ୱର୍ଗରୁ ଧରାପୃଷ୍ଠକୁ ଭଗବାନ ବୁଦ୍ଧଙ୍କ ପ୍ରତ୍ୟାବର୍ତ୍ତନ ସ୍ମରଣରେ ଲଦାଖର ଚତୁର୍ଥ ମହାନ ବୌଦ୍ଧ ପର୍ବ।',
      descriptionHi: 'तुषित देवलोक से भगवान बुद्ध के धरा पर अवतरण की स्मृति में लद्दाख का पावन बौद्ध महोत्सव।',
      descriptionEn: 'Sacred Tibetan Buddhist festival observed in Ladakh celebrating Lord Buddha descent from Tushita.',
      isGovernmentHoliday: false,
    });
  }
  if (tibetan(11, 1)) {
    pushUnique({
      id: 'losar_ladakh',
      nameOr: 'ଲୋସାର (ଲଦାଖୀ ପାରମ୍ପରିକ ନବବର୍ଷ)',
      nameHi: 'लोसार (लद्दाखी पारंपरिक नववर्ष)',
      nameEn: 'Losar (Ladakhi New Year)',
      type: 'major',
      descriptionOr: 'ଲଦାଖର ପାରମ୍ପରିକ ଶୀତକାଳୀନ ନବବର୍ଷ ମହୋତ୍ସବ ଲୋସାର — ମଠ ପ୍ରାର୍ଥନା, ଦୀପମାଳା ଓ ମେଥୋ ମଶାଲ ଯାତ୍ରା।',
      descriptionHi: 'लद्दाख का पारंपरिक नववर्ष महापर्व लोसार — बौद्ध मठों में विशेष पूजा, नृत्य एवं मेथो मशाल उत्सव।',
      descriptionEn: 'Official Ladakh New Year festival celebrated on the lunar onset preceding winter solstice (11th lunar month).',
      isGovernmentHoliday: true,
    });
  }
  if (tibetan(4, 15)) pushUnique(sagaDawa(false));
  if (tibetan(5, 10)) {
    pushUnique({
      id: 'hemis_tsechu',
      nameOr: 'ହେମିସ୍ ଚେଚୁ (ଗୁରୁ ପଦ୍ମସମ୍ଭବ ଜୟନ୍ତୀ)',
      nameHi: 'हेमिस त्सेचू महोत्सव (गुरु पद्मसंभव जयंती)',
      nameEn: 'Hemis Tsechu Festival',
      type: 'major',
      descriptionOr: 'ଲଦାଖର ହେମିସ୍ ମଠରେ ଗୁରୁ ପଦ୍ମସମ୍ଭବଙ୍କ ଜନ୍ମ ଉତ୍ସବ ଓ ପବିତ୍ର ଛାମ୍ ନୃତ୍ୟ ମହୋତ୍ସବ (ସରକାରୀ ଛୁଟି)।',
      descriptionHi: 'लद्दाख के प्रसिद्ध हेमिस मठ में गुरु पद्मसंभव जयंती पर पवित्र छाम नृत्य उत्सव (राजकीय अवकाश)।',
      descriptionEn: 'Iconic Ladakh monastic festival at Hemis Gompa honoring Guru Padmasambhava on the 10th day of the fifth Tibetan month.',
      isGovernmentHoliday: true,
    });
  }

  // Ganga Dussehra is the one yearly festival kept IN the Adhika month when Jyeshtha is doubled
  // (published: 24 May 2018, 25 May 2026; other years the usual Jyeshtha Shukla Dashami).
  if (
    lunarMonthId === 'jyestha' &&
    !(ctx.previousMonthWasAdhika ?? false) &&
    isShukla &&
    isTithiToday(10) &&
    inStates(stateEn, [
      'Uttar Pradesh',
      'Uttarakhand',
      'Bihar',
      'Jharkhand',
      'Delhi',
      'Madhya Pradesh',
      'Rajasthan',
    ])
  ) {
    pushUnique({
      id: 'ganga_dussehra',
      nameOr: 'ଗଙ୍ଗା ଦଶହରା (ମା’ ଗଙ୍ଗା ଅବତରଣ ଦିବସ)',
      nameHi: 'गंगा दशहरा (माँ गंगा अवतरण दिवस)',
      nameEn: 'Ganga Dussehra',
      type: 'major',
      descriptionOr: 'ଜ୍ୟେଷ୍ଠ ଶୁକ୍ଳ ଦଶମୀରେ ସ୍ୱର୍ଗରୁ ଧରାପୃଷ୍ଠକୁ ମା’ ଗଙ୍ଗାଙ୍କ ପବିତ୍ର ଅବତରଣ, ହରିଦ୍ୱାର-କାଶୀ ସ୍ନାନ ଓ ଆରତୀ।',
      descriptionHi: 'ज्येष्ठ शुक्ल दशमी को माँ गंगा के पावन धरा-अवतरण पर हरिद्वार, प्रयागराज व काशी में महास्नान व आरती।',
      descriptionEn: 'Auspicious Jyestha Shukla Dashami celebrating Goddess Ganga descending to Earth with river dips & Ganga Aarti.',
      isGovernmentHoliday: false,
    });
  }

  // 1. Nija Lunar Month Festivals (Adhika Masa never hosts annual state vratas/festivals)
  if (!isAdhikaMasa) {
    // Maghar Shukla 5 (published: 2024-12-06, 2025-11-25, 2026-12-14)
    if (lunarMonthId === 'margasira' && isShukla && isTithiToday(5) && inStates(stateEn, ['Punjab', 'Haryana'])) {
      pushUnique({
        id: 'guru_tegh_bahadur_martyrdom',
        nameOr: 'ଶ୍ରୀ ଗୁରୁ ତେଗ ବାହାଦୁର ଜୀ ଶହୀଦୀ ଦିବସ',
        nameHi: 'श्री गुरु तेग बहादुर जी शहीदी दिवस',
        nameEn: 'Guru Tegh Bahadur Ji Martyrdom Day',
        type: 'major',
        descriptionOr: 'ନବମ ଶିଖ ଗୁରୁ ଶ୍ରୀ ଗୁରୁ ତେଗ ବାହାଦୁର ଜୀଙ୍କ ବଳିଦାନ ସ୍ମରଣ।',
        descriptionHi: 'नवम गुरु श्री गुरु तेग बहादुर जी के बलिदान की स्मृति।',
        descriptionEn: 'In memory of the martyrdom of the ninth Sikh Guru, Sri Guru Tegh Bahadur Ji.',
        isGovernmentHoliday: stateEn === 'Punjab',
      });
    }

    // Hola Mohalla = Chet Vadi 1 (not simply the day of colours). When that Pratipada is at no sunrise
    // (2100), the day it falls in: sunrise has Purnima and the next sunrise already Dwitiya.
    const isChetVadi1 =
      (lunarMonthId === 'chaitra' && !isShukla && isTithiToday(16)) ||
      (lunarMonthId === 'phalguna' && ctx.sunriseTithiInDays?.(0) === 15 && ctx.sunriseTithiInDays?.(1) === 17);
    if (isChetVadi1 && inStates(stateEn, ['Punjab', 'Chandigarh'])) {
      pushUnique({
        id: 'hola_mohalla',
        nameOr: 'ହୋଲା ମୋହଲ୍ଲା (ଆନନ୍ଦପୁର ସାହିବ ପର୍ବ)',
        nameHi: 'होला मोहल्ला (श्री आनंदपुर साहिब पर्व)',
        nameEn: 'Hola Mohalla',
        type: 'major',
        descriptionOr: 'ଶ୍ରୀ ଆନନ୍ଦପୁର ସାହିବରେ ଗୁରୁ ଗୋବିନ୍ଦ ସିଂହ ଜୀଙ୍କ ଦ୍ୱାରା ପ୍ରବର୍ତ୍ତିତ ପାରମ୍ପରିକ ଶିଖ ବୀରତ୍ୱ ଓ ବସନ୍ତ ଉତ୍ସବ।',
        descriptionHi: 'श्री आनंदपुर साहिब में दशम गुरु गोबिंद सिंह जी द्वारा स्थापित पावन सिख शौर्य एवं वसंत महापर्व।',
        descriptionEn: 'Annual Sikh martial heritage and spring festival founded by Guru Gobind Singh Ji at Anandpur Sahib.',
        isGovernmentHoliday: false,
      });
    }

    if (lunarMonthId === 'chaitra') {
      if (!isShukla && isTithiToday(20) && inStates(stateEn, ['Madhya Pradesh', 'Rajasthan'])) {
        pushUnique({
          id: 'rang_panchami',
          nameOr: 'ରଙ୍ଗ ପଞ୍ଚମୀ (ମାଲୱା ଓ ରାଜସ୍ଥାନ ଉତ୍ସବ)',
          nameHi: 'रंग पंचमी (मालवा व राजस्थान महापर्व)',
          nameEn: 'Rang Panchami',
          type: 'major',
          descriptionOr: 'ଚୈତ୍ର କୃଷ୍ଣ ପଞ୍ଚମୀରେ ଇନ୍ଦୋର, ଉଜ୍ଜୟିନୀ ଓ ରାଜସ୍ଥାନର ପ୍ରସିଦ୍ଧ ରଙ୍ଗ ପଞ୍ଚମୀ ଉତ୍ସବ ଓ ଗେର ଶୋଭାଯାତ୍ରା।',
          descriptionHi: 'चैत्र कृष्ण पंचमी को इंदौर, उज्जैन एवं राजस्थान में पारंपरिक गेर व रंग पंचमी महोत्सव।',
          descriptionEn: 'Vibrant Malwa and Rajasthan festival of colors celebrated on Chaitra Krishna Panchami five days after Holi.',
          isGovernmentHoliday: false,
        });
      }

      if (
        !isShukla &&
        isTithiToday(23) &&
        inStates(stateEn, ['Rajasthan', 'Haryana', 'Delhi', 'Uttar Pradesh', 'Madhya Pradesh'])
      ) {
        pushUnique({
          id: 'sheetala_ashtami',
          nameOr: 'ଶୀତଳା ଅଷ୍ଟମୀ (ବାସୋଡ଼ା ବ୍ରତ)',
          nameHi: 'शीतला अष्टमी (बासोड़ा पूजन)',
          nameEn: 'Sheetala Ashtami (Basoda)',
          type: 'puja',
          descriptionOr: 'ଚୈତ୍ର କୃଷ୍ଣ ଅଷ୍ଟମୀରେ ମା’ ଶୀତଳାଙ୍କ ପୂଜା ଓ ପୂର୍ବ ଦିନ ପ୍ରସ୍ତୁତ ଶୀତଳ ନୈବେଦ୍ୟ ଅର୍ପଣ ପର୍ବ (ବାସୋଡ଼ା)।',
          descriptionHi: 'चैत्र कृष्ण अष्टमी को माँ शीतला देवी का पूजन एवं एक दिन पूर्व बने बासी पकवान अर्पण का बासोड़ा पर्व।',
          descriptionEn: 'Traditional Chaitra Krishna Ashtami worship of Goddess Sheetala with pre-cooked Basoda offerings.',
          isGovernmentHoliday: false,
        });
      }

      if (isShukla && isTithiToday(3) && stateEn === 'Jharkhand') {
        pushUnique({
          id: 'sarhul',
          nameOr: 'ସରହୁଲ ମହୋତ୍ସବ (ଝାଡ଼ଖଣ୍ଡ ପ୍ରକୃତି ପର୍ବ)',
          nameHi: 'सरहुल महापर्व (झारखंड प्रकृति एवं वसंत उत्सव)',
          nameEn: 'Sarhul Festival',
          type: 'major',
          descriptionOr: 'ଝାଡ଼ଖଣ୍ଡର ସର୍ବପ୍ରମୁଖ ଆଦିବାସୀ ପ୍ରକୃତି ଓ ଶାଳ-ପୁଷ୍ପ ନବବର୍ଷ ମହୋତ୍ସବ — ସରହୁଲ।',
          descriptionHi: 'झारखंड का सर्वप्रमुख प्रकृति एवं साल-पुष्प नववर्ष महापर्व सरहुल (राजकीय अवकाश)।',
          descriptionEn: 'Premier Jharkhand tribal spring & nature festival celebrating new Sal blossoms (Official State Holiday).',
          isGovernmentHoliday: true,
        });
      }

      if (isShukla && isTithiToday(6) && inStates(stateEn, ['Bihar', 'Jharkhand', 'Uttar Pradesh'])) {
        pushUnique({
          id: 'chaiti_chhath',
          nameOr: 'ଚୈତି ଛଟ୍ ପୂଜା (ବାସନ୍ତୀ ସୂର୍ଯ୍ୟ ଷଷ୍ଠୀ)',
          nameHi: 'चैती छठ पूजा (वासंती सूर्य षष्ठी)',
          nameEn: 'Chaiti Chhath Puja',
          type: 'major',
          descriptionOr: 'ଚୈତ୍ର ଶୁକ୍ଳ ଷଷ୍ଠୀରେ ବିହାର, ଝାଡ଼ଖଣ୍ଡ ଓ ପୂର୍ବ ଉତ୍ତରପ୍ରଦେଶର ବାସନ୍ତୀ ଛଟ୍ ଓ ସୂର୍ଯ୍ୟ ଅର୍ଘ୍ୟ ବ୍ରତ।',
          descriptionHi: 'चैत्र शुक्ल षष्ठी पर बिहार, झारखंड एवं पूर्वी उत्तर प्रदेश का पावन वासंती छठ व सूर्य अर्घ्य महाव्रत।',
          descriptionEn: 'Spring Chhath Puja dedicated to Lord Surya and Chhathi Maiya on Chaitra Shukla Shashthi.',
          isGovernmentHoliday: false,
        });
      }
    }

    if (lunarMonthId === 'baisakha') {
      if (ctx.windowFestivals.sita && inStates(stateEn, ['Bihar', 'Uttar Pradesh', 'Jharkhand'])) {
        pushUnique({
          id: 'janaki_navami',
          nameOr: 'ଜାନକୀ ନବମୀ (ମାତା ସୀତା ଆବିର୍ଭାବ ଦିବସ)',
          nameHi: 'जानकी नवमी (माता सीता प्राकट्य दिवस)',
          nameEn: 'Janaki Navami (Sita Navami)',
          type: 'major',
          descriptionOr: 'ବୈଶାଖ ଶୁକ୍ଳ ନବମୀରେ ମିଥିଲା ଓ ଅଯୋଧ୍ୟାରେ ମାତା ଜାନକୀଙ୍କ ପବିତ୍ର ଆବିର୍ଭାବ ମହୋତ୍ସବ।',
          descriptionHi: 'वैशाख शुक्ल नवमी को मिथिला, सीतामढ़ी एवं अयोध्या में माता जानकी का पावन प्राकट्योत्सव।',
          descriptionEn: 'Sacred appearance anniversary of Goddess Sita observed with devotion in Mithila, Bihar & Ayodhya.',
          isGovernmentHoliday: stateEn === 'Bihar',
        });
      }
    }

    if (lunarMonthId === 'jyestha') {
      if (
        isShukla &&
        isTithiToday(3) &&
        inStates(stateEn, ['Rajasthan', 'Himachal Pradesh', 'Madhya Pradesh', 'Haryana'])
      ) {
        pushUnique({
          id: 'maharana_pratap_jayanti',
          nameOr: 'ମହାରାଣା ପ୍ରତାପ ଜୟନ୍ତୀ',
          nameHi: 'महाराणा प्रताप जयंती (शौर्य दिवस)',
          nameEn: 'Maharana Pratap Jayanti',
          type: 'major',
          descriptionOr: 'ଜ୍ୟେଷ୍ଠ ଶୁକ୍ଳ ତୃତୀୟାରେ ମେୱାଡ଼ର ଅଜେୟ ବୀର ଶିରୋମଣି ମହାରାଣା ପ୍ରତାପଙ୍କ ଜନ୍ମ ଜୟନ୍ତୀ।',
          descriptionHi: 'ज्येष्ठ शुक्ल तृतीया को मेवाड़ के वीर शिरोमणि महाराणा प्रताप की पावन जन्म जयंती।',
          descriptionEn: 'Birth anniversary of Mewar warrior-king Maharana Pratap observed per Hindu tithi on Jyestha Shukla Tritiya.',
          isGovernmentHoliday: inStates(stateEn, ['Rajasthan', 'Himachal Pradesh', 'Haryana']),
        });
      }

      if (isShukla && isTithiToday(4) && inStates(stateEn, ['Punjab', 'Chandigarh', 'Haryana'])) {
        pushUnique({
          id: 'guru_arjan_dev_martyrdom',
          nameOr: 'ଶ୍ରୀ ଗୁରୁ ଅର୍ଜନ ଦେବ ଜୀ ଶହୀଦୀ ଦିବସ',
          nameHi: 'श्री गुरु अर्जन देव जी शहीदी दिवस',
          nameEn: 'Guru Arjan Dev Ji Martyrdom Day',
          type: 'major',
          descriptionOr: 'ଜ୍ୟେଷ୍ଠ ଶୁକ୍ଳ ଚତୁର୍ଥୀରେ ପଞ୍ଚମ ଶିଖ ଗୁରୁ ଶ୍ରୀ ଗୁରୁ ଅର୍ଜନ ଦେବ ଜୀଙ୍କ ପବିତ୍ର ବଳିଦାନ ସ୍ମରଣ ଓ ଛବିଲ ସେବା।',
          descriptionHi: 'ज्येष्ठ शुक्ल चतुर्थी को पंचम गुरु श्री गुरु अर्जन देव जी का पावन बलिदान दिवस व मीठे जल की छबील सेवा।',
          descriptionEn: 'Martyrdom commemoration of Fifth Sikh Guru Sri Guru Arjan Dev Ji marked by Chhabeel service.',
          isGovernmentHoliday: inStates(stateEn, ['Punjab', 'Haryana']),
        });
      }

      if (isShukla && isTithiToday(8) && stateEn === 'Jammu and Kashmir') {
        pushUnique({
          id: 'kheer_bhawani',
          nameOr: 'ଜ୍ୟେଷ୍ଠା ଅଷ୍ଟମୀ — ମେଳା କ୍ଷୀର ଭବାନୀ',
          nameHi: 'ज्येष्ठा अष्टमी (मेला खीर भवानी, कश्मीर)',
          nameEn: 'Kheer Bhawani Mela (Zyeshtha Ashtami)',
          type: 'major',
          descriptionOr: 'ଜ୍ୟେଷ୍ଠ ଶୁକ୍ଳ ଅଷ୍ଟମୀରେ କାଶ୍ମୀର ତୁଳମୁଲ୍ଲା ଶ୍ରୀ ରାଗନ୍ୟା ଦେବୀ ମାତା କ୍ଷୀର ଭବାନୀଙ୍କ ବାର୍ଷିକ ମହୋତ୍ସବ।',
          descriptionHi: 'ज्येष्ठ शुक्ल अष्टमी को कश्मीर के तुलमुल्ला में माता रागन्या देवी (खीर भवानी) का प्रमुख वार्षिक मेला।',
          descriptionEn: 'Major annual pilgrimage of Kashmiri devotees to Maa Ragneya Devi Shrine at Tulmulla on Jyestha Shukla Ashtami.',
          isGovernmentHoliday: true,
        });
      }

      if (
        isShukla &&
        isTithiToday(11) &&
        inStates(stateEn, [
          'Uttar Pradesh',
          'Bihar',
          'Rajasthan',
          'Madhya Pradesh',
          'Delhi',
          'Haryana',
          'Punjab',
          'Chandigarh',
          'Uttarakhand',
          'Himachal Pradesh',
          'Jharkhand',
          'Chhattisgarh',
        ])
      ) {
        pushUnique({
          id: 'nirjala_ekadashi',
          nameOr: 'ନିର୍ଜଳା ଏକାଦଶୀ (ଭୀମସେନୀ ଏକାଦଶୀ)',
          nameHi: 'निर्जला एकादशी (भीमसेनी एकादशी)',
          nameEn: 'Nirjala Ekadashi',
          type: 'vrata',
          descriptionOr: 'ଜ୍ୟେଷ୍ଠ ଶୁକ୍ଳ ଏକାଦଶୀରେ ଜଳହୀନ କଠୋର ନିର୍ଜଳା ବ୍ରତ, ଜଳ-ସର୍ବତ ଛବିଲ ଓ କଳସ ଦାନ।',
          descriptionHi: 'ज्येष्ठ शुक्ल एकादशी को अन्न-जल त्याग कर रखा जाने वाला महाव्रत एवं शरबत-प्याऊ सेवा व जल कलश दान।',
          descriptionEn: 'Revered waterless Ekadashi fast on Jyestha Shukla Ekadashi accompanied by water & fruit charity.',
          isGovernmentHoliday: false,
        });
      }

      if (
        isPurnimaToday() &&
        inStates(stateEn, [
          'Uttar Pradesh',
          'Madhya Pradesh',
          'Chhattisgarh',
          'Haryana',
          'Punjab',
          'Chandigarh',
          'Himachal Pradesh',
          'Delhi',
          'Bihar',
        ])
      ) {
        pushUnique({
          id: 'kabir_jayanti',
          nameOr: 'ସନ୍ଥ କବୀର ଦାସ ଜୟନ୍ତୀ (ଜ୍ୟେଷ୍ଠ ପୂର୍ଣ୍ଣିମା)',
          nameHi: 'संत कबीर दास जयंती (ज्येष्ठ पूर्णिमा)',
          nameEn: 'Sant Kabir Das Jayanti',
          type: 'major',
          descriptionOr: 'ଜ୍ୟେଷ୍ଠ ପୂର୍ଣ୍ଣିମାରେ ଭକ୍ତିମାର୍ଗର ମହାନ ସନ୍ଥ ଓ କବି ସନ୍ଥ କବୀର ସାହେବଙ୍କ ଆବିର୍ଭାବ ଜୟନ୍ତୀ।',
          descriptionHi: 'ज्येष्ठ पूर्णिमा को महान भक्ति संत एवं समाज सुधारक कबीर दास जी की पावन प्राकट्य जयंती।',
          descriptionEn: 'Birth anniversary of mystic poet-saint Sant Kabir Das observed on Jyestha Purnima.',
          isGovernmentHoliday: inStates(stateEn, ['Haryana', 'Punjab', 'Himachal Pradesh', 'Chhattisgarh']),
        });
      }
    }

    if (lunarMonthId === 'sravana') {
      if (isAmavasyaToday() && stateEn === 'Chhattisgarh') {
        pushUnique({
          id: 'hareli',
          nameOr: 'ହରେଲୀ ତିହାର (ଛତିଶଗଡ଼ କୃଷି ନବବର୍ଷ)',
          nameHi: 'हरेली तिहार (छत्तीसगढ़ कृषि पर्व)',
          nameEn: 'Hareli Festival',
          type: 'major',
          descriptionOr: 'ଶ୍ରାବଣ ଅମାବାସ୍ୟାରେ ଛତିଶଗଡ଼ର ପ୍ରଥମ ବଡ଼ କୃଷି ଓ ହଳ-ଲଙ୍ଗଳ ପୂଜନ ପର୍ବ ହରେଲୀ (ସରକାରୀ ଛୁଟି)।',
          descriptionHi: 'श्रावण अमावस्या पर छत्तीसगढ़ का प्रथम प्रमुख लोक व कृषि पर्व हरेली — हल-बैल पूजन एवं गेड़ी उत्सव।',
          descriptionEn: 'First monsoon agricultural festival of Chhattisgarh honoring farm tools and greenery (Official State Holiday).',
          isGovernmentHoliday: true,
        });
      }
    }

    if (lunarMonthId === 'bhadraba') {
      if (!isShukla && isTithiToday(18) && inStates(stateEn, ['Rajasthan', 'Uttar Pradesh', 'Madhya Pradesh', 'Bihar'])) {
        pushUnique({
          id: 'kajari_teej',
          nameOr: 'କଜରୀ ତୀଜ / ବଡ଼ି ତୀଜ (ସାତୁଡ଼ି ତୀଜ)',
          nameHi: 'कजरी तीज / बड़ी तीज (सातूड़ी तीज)',
          nameEn: 'Kajari Teej (Badi / Satudi Teej)',
          type: 'vrata',
          descriptionOr: 'ଭାଦ୍ରବ କୃଷ୍ଣ ତୃତୀୟାରେ ରାଜସ୍ଥାନ, ଉତ୍ତରପ୍ରଦେଶ, ମଧ୍ୟପ୍ରଦେଶ ଓ ବିହାରର ପବିତ୍ର କଜରୀ ତୀଜ ଓ ଚନ୍ଦ୍ର ପୂଜା।',
          descriptionHi: 'भाद्रपद कृष्ण तृतीया को राजस्थान व उत्तर-मध्य भारत में सातू भोग व चंद्र अर्घ्य का कजरी तीज व्रत।',
          descriptionEn: 'Major Krishna Tritiya women fast observed with neem worship, folk songs and moon arghya.',
          isGovernmentHoliday: false,
        });
      }

      if (
        !isShukla &&
        isTithiToday(24) &&
        inStates(stateEn, ['Rajasthan', 'Haryana', 'Himachal Pradesh', 'Punjab', 'Uttar Pradesh'])
      ) {
        pushUnique({
          id: 'goga_navami',
          nameOr: 'ଗୋଗା ନବମୀ (ଜାହର ବୀର ଗୋଗାଜୀ ପର୍ବ)',
          nameHi: 'गोगा नवमी (जाहरवीर गोगाजी पर्व)',
          nameEn: 'Goga Navami',
          type: 'puja',
          descriptionOr: 'ଭାଦ୍ରବ କୃଷ୍ଣ ନବମୀରେ ରାଜସ୍ଥାନ, ହରିୟାଣା, ହିମାଚଳ ଓ ପଞ୍ଜାବରେ ଲୋକଦେବତା ଶ୍ରୀ ଗୋଗାଜୀ ମହାରାଜଙ୍କ ପୂଜା।',
          descriptionHi: 'भाद्रपद कृष्ण नवमी को राजस्थान, हरियाणा, हिमाचल व पंजाब में लोकदेवता जाहरवीर गोगाजी महाराज की आराधना।',
          descriptionEn: 'Traditional Bhadrapada Krishna Navami worship of folk deity Gogaji Maharaj across Rajasthan & North India.',
          isGovernmentHoliday: false,
        });
      }

      if (ctx.isShuklaPratipadaToday && inStates(stateEn, ['Punjab', 'Chandigarh'])) {
        pushUnique({
          id: 'guru_granth_sahib_parkash',
          nameOr: 'ପ୍ରଥମ ପ୍ରକାଶ ଉତ୍ସବ — ଶ୍ରୀ ଗୁରୁ ଗ୍ରନ୍ଥ ସାହିବ ଜୀ',
          nameHi: 'प्रथम प्रकाश उत्सव श्री गुरु ग्रंथ साहिब जी',
          nameEn: 'First Parkash Utsav Sri Guru Granth Sahib Ji',
          type: 'major',
          descriptionOr: 'ଭାଦ୍ରବ ଶୁକ୍ଳ ପ୍ରତିପଦାରେ ଶ୍ରୀ ହରମନ୍ଦିର ସାହିବ (ଅମୃତସର)ରେ ଆଦି ଗ୍ରନ୍ଥ ସାହିବଙ୍କ ପ୍ରଥମ ପ୍ରକାଶ ଦିବସ।',
          descriptionHi: 'भाद्रपद शुक्ल प्रतिपदा को श्री हरमंदिर साहिब (अमृतसर) में श्री गुरु ग्रंथ साहिब जी का प्रथम प्रकाश पर्व।',
          descriptionEn: 'Commemorates the historic 1604 installation of Sri Guru Granth Sahib Ji at Harmandir Sahib, Amritsar.',
          isGovernmentHoliday: false,
        });
      }

      if (isShukla && isTithiToday(8) && stateEn === 'Uttarakhand') {
        pushUnique({
          id: 'nanda_devi_ashtami',
          nameOr: 'ମା’ ନନ୍ଦା ଦେବୀ ଅଷ୍ଟମୀ ମହୋତ୍ସବ (କୁମାଉଁ-ଗଡ଼ୱାଲ)',
          nameHi: 'माँ नंदा देवी अष्टमी महोत्सव (कुमाऊँ-गढ़वाल)',
          nameEn: 'Nanda Devi Ashtami Festival',
          type: 'major',
          descriptionOr: 'ଭାଦ୍ରବ ଶୁକ୍ଳ ଅଷ୍ଟମୀରେ ଅଲମୋଡ଼ା, ନୈନିତାଲ ଓ ଗଡ଼ୱାଲରେ ଉତ୍ତରାଖଣ୍ଡର ଇଷ୍ଟଦେବୀ ନନ୍ଦା-ସୁନନ୍ଦା ପୂଜା।',
          descriptionHi: 'भाद्रपद शुक्ल अष्टमी को अल्मोड़ा, नैनीताल व गढ़वाल में उत्तराखंड की अधिष्ठात्री माँ नंदा-सुनंदा महोत्सव।',
          descriptionEn: 'Premier Kumaon & Garhwal cultural-devotional festival honoring Goddess Nanda Devi on Radha Ashtami.',
          isGovernmentHoliday: false,
        });
      }

      if (isShukla && isTithiToday(10) && stateEn === 'Rajasthan') {
        pushUnique({
          id: 'ramdev_teja_dashami',
          nameOr: 'ବାବା ରାମଦେବ ଜୟନ୍ତୀ ଓ ତେଜା ଦଶମୀ',
          nameHi: 'बाबा रामदेव जयंती एवं तेजा दशमी',
          nameEn: 'Baba Ramdev Jayanti & Teja Dashami',
          type: 'major',
          descriptionOr: 'ଭାଦ୍ରବ ଶୁକ୍ଳ ଦଶମୀରେ ରୁଣେଚା ବାବା ରାମଦେବ ଜୀ ଓ ବୀର ତେଜାଜୀ ମହାରାଜଙ୍କ ମହାମେଳା (ରାଜସ୍ଥାନ ସରକାରୀ ଛୁଟି)।',
          descriptionHi: 'भाद्रपद शुक्ल दशमी को रुणेचा बाबा रामदेव पीर एवं लोकदेवता वीर तेजाजी महाराज महोत्सव (राजकीय अवकाश)।',
          descriptionEn: 'Official Rajasthan State Holiday honoring Baba Ramdev Ji of Ramdevra & Veer Tejaji Maharaj.',
          isGovernmentHoliday: true,
        });
      }

      if (isShukla && isTithiToday(11) && inStates(stateEn, ['Jharkhand', 'Chhattisgarh', 'Bihar'])) {
        pushUnique({
          id: 'karma_puja',
          nameOr: 'କରମା ପୂଜା (କରମ ପରବ)',
          nameHi: 'करमा पूजा / करम परब',
          nameEn: 'Karma Puja (Karam Parab)',
          type: 'major',
          descriptionOr: 'ଭାଦ୍ରବ ଶୁକ୍ଳ ଏକାଦଶୀରେ ଝାଡ଼ଖଣ୍ଡ, ଛତିଶଗଡ଼ ଓ ବିହାରର ପ୍ରମୁଖ କୃଷି, ଭାଇଚାରା ଓ ପ୍ରକୃତି ପର୍ବ କରମା।',
          descriptionHi: 'भाद्रपद शुक्ल एकादशी को झारखंड, छत्तीसगढ़ व बिहार का प्रमुख करम वृक्ष पूजन एवं लोक नृत्य महापर्व।',
          descriptionEn: 'Major harvest & brotherhood festival worshipping the sacred Karam tree (Official Jharkhand State Holiday).',
          isGovernmentHoliday: stateEn === 'Jharkhand',
        });
      }
    }

    if (lunarMonthId === 'kartika') {
      if (!isShukla && isTithiToday(17) && inStates(stateEn, ['Punjab', 'Chandigarh'])) {
        pushUnique({
          id: 'guru_ram_das_prakash',
          nameOr: 'ଶ୍ରୀ ଗୁରୁ ରାମ ଦାସ ଜୀ ପ୍ରକାଶ ପର୍ବ',
          nameHi: 'श्री गुरु राम दास जी प्रकाश पर्व',
          nameEn: 'Guru Ram Das Ji Prakash Parv',
          type: 'major',
          descriptionOr: 'କାର୍ତ୍ତିକ କୃଷ୍ଣ ଦ୍ୱିତୀୟାରେ ଅମୃତସର ପ୍ରତିଷ୍ଠାତା ଚତୁର୍ଥ ଗୁରୁ ଶ୍ରୀ ଗୁରୁ ରାମ ଦାସ ଜୀଙ୍କ ଜନ୍ମୋତ୍ସବ।',
          descriptionHi: 'कार्तिक कृष्ण द्वितीया को श्री अमृतसर साहिब के संस्थापक चतुर्थ गुरु श्री गुरु राम दास जी का प्रकाश उत्सव।',
          descriptionEn: 'Birth celebration of Fourth Sikh Guru Sri Guru Ram Das Ji, founder of Amritsar.',
          isGovernmentHoliday: false,
        });
      }


      if (
        ctx.windowFestivals.ahoi &&
        inStates(stateEn, [
          'Rajasthan',
          'Uttar Pradesh',
          'Delhi',
          'Haryana',
          'Punjab',
          'Chandigarh',
          'Madhya Pradesh',
          'Uttarakhand',
          'Himachal Pradesh',
          'Bihar',
        ])
      ) {
        pushUnique({
          id: 'ahoi_ashtami',
          nameOr: 'ଅହୋଇ ଅଷ୍ଟମୀ ବ୍ରତ (ସନ୍ତାନ ଦୀର୍ଘାୟୁ ବ୍ରତ)',
          nameHi: 'अहोई अष्टमी व्रत (संतान रक्षा महाव्रत)',
          nameEn: 'Ahoi Ashtami Vrata',
          type: 'vrata',
          descriptionOr: 'କାର୍ତ୍ତିକ କୃଷ୍ଣ ଅଷ୍ଟମୀରେ ସନ୍ତାନମାନଙ୍କ କଲ୍ୟାଣ ଓ ଦୀର୍ଘାୟୁ ପାଇଁ ମା’ ମାନଙ୍କ ଅହୋଇ ମାତା ଓ ତାରା ଦର୍ଶନ ବ୍ରତ।',
          descriptionHi: 'कार्तिक कृष्ण अष्टमी को संतान की सुख-समृद्धि एवं दीर्घायु हेतु माताओं द्वारा तारों को अर्घ्य का अहोई अष्टमी व्रत।',
          descriptionEn: 'Major North Indian maternal fast on Kartika Krishna Ashtami concluded upon sighting the evening stars.',
          isGovernmentHoliday: false,
        });
      }
    }

    if (lunarMonthId === 'margasira') {
      if (
        ctx.windowFestivals.kalabhairav &&
        inStates(stateEn, [
          'Uttar Pradesh',
          'Madhya Pradesh',
          'Rajasthan',
          'Uttarakhand',
          'Delhi',
          'Jammu and Kashmir',
        ])
      ) {
        pushUnique({
          id: 'kalabhairav_ashtami',
          nameOr: 'କାଳଭୈରବ ଅଷ୍ଟମୀ (ଭୈରବ ଜୟନ୍ତୀ)',
          nameHi: 'कालभैरव अष्टमी (श्री भैरव जयंती)',
          nameEn: 'Kalabhairav Ashtami',
          type: 'puja',
          descriptionOr: 'ମାର୍ଗଶିର କୃଷ୍ଣ ଅଷ୍ଟମୀରେ କାଶୀ ଓ ଉଜ୍ଜୟିନୀ କୋତୱାଲ ବାବା କାଳଭୈରବଙ୍କ ପବିତ୍ର ଆବିର୍ଭାବ ଓ ପୂଜନ।',
          descriptionHi: 'मार्गशीर्ष कृष्ण अष्टमी को काशी व उज्जैन के कोतवाल श्री कालभैरव बाबा की पावन प्राकट्य जयंती।',
          descriptionEn: 'Sacred manifestation anniversary of Lord Kalabhairava revered especially in Varanasi & Ujjain.',
          isGovernmentHoliday: false,
        });
      }

      if (isShukla && isTithiToday(5) && inStates(stateEn, ['Bihar', 'Uttar Pradesh', 'Jharkhand', 'Madhya Pradesh'])) {
        pushUnique({
          id: 'vivah_panchami',
          nameOr: 'ବିବାହ ପଞ୍ଚମୀ (ଶ୍ରୀରାମ-ସୀତା ବିବାହୋତ୍ସବ)',
          nameHi: 'विवाह पंचमी (श्रीराम-सीता विवाहोत्सव)',
          nameEn: 'Vivah Panchami',
          type: 'major',
          descriptionOr: 'ମାର୍ଗଶିର ଶୁକ୍ଳ ପଞ୍ଚମୀରେ ଅଯୋଧ୍ୟା, ମିଥିଲା ଓ ଜନକପୁର ଧାମରେ ପ୍ରଭୁ ଶ୍ରୀରାମଚନ୍ଦ୍ର ଓ ମାତା ସୀତାଙ୍କ ଦିବ୍ୟ ବିବାହ ପର୍ବ।',
          descriptionHi: 'मार्गशीर्ष शुक्ल पंचमी को मिथिला, बिहार एवं अयोध्या में मर्यादा पुरुषोत्तम श्रीराम व माता जानकी का पावन विवाहोत्सव।',
          descriptionEn: 'Anniversary of the divine wedding of Lord Rama and Goddess Sita celebrated across Bihar & Ayodhya.',
          isGovernmentHoliday: false,
        });
      }

      if (
        isShukla &&
        isTithiToday(11) &&
        inStates(stateEn, [
          'Haryana',
          'Uttar Pradesh',
          'Delhi',
          'Rajasthan',
          'Madhya Pradesh',
          'Uttarakhand',
          'Himachal Pradesh',
        ])
      ) {
        pushUnique({
          id: 'gita_jayanti',
          nameOr: stateEn === 'Haryana' ? 'ଗୀତା ଜୟନ୍ତୀ (କୁରୁକ୍ଷେତ୍ର ମହୋତ୍ସବ) ଓ ମୋକ୍ଷଦା ଏକାଦଶୀ' : 'ଗୀତା ଜୟନ୍ତୀ ଓ ମୋକ୍ଷଦା ଏକାଦଶୀ',
          nameHi: stateEn === 'Haryana' ? 'गीता जयंती (कुरुक्षेत्र महोत्सव) एवं मोक्षदा एकादशी' : 'गीता जयंती एवं मोक्षदा एकादशी',
          nameEn: stateEn === 'Haryana' ? 'Gita Jayanti (Kurukshetra Mahotsav) & Mokshada Ekadashi' : 'Gita Jayanti & Mokshada Ekadashi',
          type: 'major',
          descriptionOr: 'ମାର୍ଗଶିର ଶୁକ୍ଳ ଏକାଦଶୀରେ କୁରୁକ୍ଷେତ୍ର ଧର୍ମକ୍ଷେତ୍ରରେ ଶ୍ରୀମଦ୍ଭଗବଦ୍‌ଗୀତା ଉପଦେଶ ଓ ମୋକ୍ଷଦା ଏକାଦଶୀ।',
          descriptionHi: 'मार्गशीर्ष शुक्ल एकादशी को धर्मक्षेत्र कुरुक्षेत्र में भगवान श्रीकृष्ण द्वारा श्रीमद्भगवद्गीता उपदेश दिवस एवं मोक्षदा एकादशी।',
          descriptionEn: 'Commemorates the sacred revelation of the Bhagavad Gita at Kurukshetra along with Mokshada Ekadashi.',
          isGovernmentHoliday: false,
        });
      }

      if (
        (ctx.isPurnimaDuskToday ?? isPurnimaToday()) &&
        inStates(stateEn, ['Madhya Pradesh', 'Rajasthan', 'Uttar Pradesh', 'Delhi', 'Uttarakhand'])
      ) {
        pushUnique({
          id: 'dattatreya_jayanti',
          nameOr: 'ଶ୍ରୀ ଦତ୍ତାତ୍ରେୟ ଜୟନ୍ତୀ (ମାର୍ଗଶିର ପୂର୍ଣ୍ଣିମା)',
          nameHi: 'श्री दत्तात्रेय जयंती (मार्गशीर्ष पूर्णिमा)',
          nameEn: 'Dattatreya Jayanti (Margashirsha Purnima)',
          type: 'puja',
          descriptionOr: 'ମାର୍ଗଶିର ପୂର୍ଣ୍ଣିମାରେ ତ୍ରିଦେବ ସ୍ୱରୂପ ଗୁରୁ ଦତ୍ତାତ୍ରେୟ ଜୟନ୍ତୀ, ପବିତ୍ର ସ୍ନାନ ଓ ବତିଶଗୁଣା ଦାନ ପର୍ବ।',
          descriptionHi: 'मार्गशीर्ष पूर्णिमा को त्रिदेव स्वरूप श्री गुरु दत्तात्रेय जी की जन्म जयंती एवं पावन अन्नपूर्णा-बत्तीसी दान पर्व।',
          descriptionEn: 'Birth celebration of Lord Dattatreya observed with charity and sacred dips on Margashirsha Purnima.',
          isGovernmentHoliday: false,
        });
      }
    }

    if (lunarMonthId === 'pausha') {

      if (
        isShukla &&
        isTithiToday(7) &&
        inStates(stateEn, [
          'Punjab',
          'Chandigarh',
          'Haryana',
          'Himachal Pradesh',
          'Bihar',
          'Jammu and Kashmir',
          'Delhi',
          'Uttar Pradesh',
          'Uttarakhand',
          'Rajasthan',
        ])
      ) {
        pushUnique({
          id: 'guru_gobind_singh_jayanti',
          nameOr: 'ଶ୍ରୀ ଗୁରୁ ଗୋବିନ୍ଦ ସିଂହ ଜୀ ପ୍ରକାଶ ପର୍ବ',
          nameHi: 'श्री गुरु गोबिंद सिंह जी प्रकाश पर्व (जन्म जयंती)',
          nameEn: 'Guru Gobind Singh Ji Prakash Parv',
          type: 'major',
          descriptionOr: 'ପୌଷ ଶୁକ୍ଳ ସପ୍ତମୀରେ ଖାଲସା ପନ୍ଥ ପ୍ରତିଷ୍ଠାତା ଦଶମ ଗୁରୁ ଶ୍ରୀ ଗୁରୁ ଗୋବିନ୍ଦ ସିଂହ ଜୀଙ୍କ ପବିତ୍ର ଜନ୍ମ ଜୟନ୍ତୀ (ପାଟନା ସାହିବ)।',
          descriptionHi: 'पौष शुक्ल सप्तमी को खालसा पंथ के संस्थापक दशमेश पिता श्री गुरु गोबिंद सिंह जी का पावन प्रकाश पर्व (पटना साहिब)।',
          descriptionEn: 'Birth anniversary of Tenth Sikh Guru Sri Guru Gobind Singh Ji observed per Nanakshahi lunar Shukla Saptami.',
          isGovernmentHoliday: inStates(stateEn, [
            'Punjab',
            'Chandigarh',
            'Haryana',
            'Himachal Pradesh',
            'Bihar',
            'Jammu and Kashmir',
          ]),
        });
      }

      if (isPurnimaToday() && stateEn === 'Chhattisgarh') {
        pushUnique({
          id: 'chherchera',
          nameOr: 'ଛେରଛେରା ମହୋତ୍ସବ (ପୌଷ ଓ ଶାକମ୍ଭରୀ ପୂର୍ଣ୍ଣିମା)',
          nameHi: 'छेरछेरा पुन्नी महापर्व (शाकंभरी पूर्णिमा)',
          nameEn: 'Chherchera & Shakambhari Purnima',
          type: 'major',
          descriptionOr: 'ପୌଷ ପୂର୍ଣ୍ଣିମାରେ ଛତିଶଗଡ଼ର ମହାନ ନୂତନ ଅନ୍ନଦାନ ଓ ଲୋକ ସଦ୍‌ଭାବ ପର୍ବ ଛେରଛେରା ପୁନ୍ନି (ସରକାରୀ ଛୁଟି)।',
          descriptionHi: 'पौष पूर्णिमा पर छत्तीसगढ़ का पारंपरिक नवान्न महादान एवं लोक सद्भाव पर्व छेरछेरा पुन्नी (राजकीय अवकाश)।',
          descriptionEn: 'Official Chhattisgarh harvest generosity festival celebrated on Pausha Purnima.',
          isGovernmentHoliday: true,
        });
      }

      if (
        isPurnimaToday() &&
        inStates(stateEn, ['Uttar Pradesh', 'Rajasthan', 'Uttarakhand', 'Bihar', 'Madhya Pradesh', 'Delhi'])
      ) {
        pushUnique({
          id: 'pausha_purnima',
          nameOr: 'ପୌଷ ପୂର୍ଣ୍ଣିମା (ଶାକମ୍ଭରୀ ପୂର୍ଣ୍ଣିମା ଓ ମାଘ ମେଳା ଆରମ୍ଭ)',
          nameHi: 'पौष पूर्णिमा (शाकंभरी जयंती एवं माघ मेला प्रारंभ)',
          nameEn: 'Pausha Purnima & Shakambhari Jayanti',
          type: 'major',
          descriptionOr: 'ପ୍ରୟାଗରାଜ ସଙ୍ଗମରେ ମାଘ ମେଳା ଓ କଳ୍ପବାସ ଆରମ୍ଭ ତଥା ମା’ ଶାକମ୍ଭରୀ ପୂର୍ଣ୍ଣିମା ମହୋତ୍ସବ।',
          descriptionHi: 'प्रयागराज संगम में माघ मेला व कल्पवास प्रारंभ तथा माँ शाकंभरी देवी पूर्णिमा महोत्सव।',
          descriptionEn: 'Auspicious Pausha full moon marking Prayagraj Magh Mela Kalpavas beginning and Shakambhari Jayanti.',
          isGovernmentHoliday: false,
        });
      }
    }

    if (lunarMonthId === 'magha') {
      if (
        isAmavasyaToday() &&
        inStates(stateEn, ['Uttar Pradesh', 'Bihar', 'Uttarakhand', 'Madhya Pradesh', 'Rajasthan', 'Delhi', 'Jharkhand'])
      ) {
        pushUnique({
          id: 'mauni_amavasya',
          nameOr: 'ମୌନୀ ଅମାବାସ୍ୟା (ମାଘୀ ସଙ୍ଗମ ମହାସ୍ନାନ)',
          nameHi: 'मौनी अमावस्या (माघी प्रयाग संगम महास्नान)',
          nameEn: 'Mauni Amavasya',
          type: 'major',
          descriptionOr: 'ମାଘ ଅମାବାସ୍ୟାରେ ମୌନ ବ୍ରତ, ପ୍ରୟାଗରାଜ ତ୍ରିବେଣୀ ସଙ୍ଗମ ମହାସ୍ନାନ ଓ ପବିତ୍ର ତିଳ-ବସ୍ତ୍ର ଦାନ।',
          descriptionHi: 'माघ कृष्ण अमावस्या को मौन साधना, प्रयागराज संगम शाही स्नान एवं तिल-वस्त्र महादान।',
          descriptionEn: 'Prime Magha Mela bathing day observed with silent penance, holy dips, and charity.',
          isGovernmentHoliday: false,
        });
      }

      if (isShukla && isTithiToday(7) && stateEn === 'Madhya Pradesh') {
        pushUnique({
          id: 'narmada_jayanti',
          nameOr: 'ମା’ ନର୍ମଦା ଜୟନ୍ତୀ (ମଧ୍ୟପ୍ରଦେଶ)',
          nameHi: 'माँ नर्मदा जयंती (अमरकंटक-नर्मदापुरम महापर्व)',
          nameEn: 'Maa Narmada Jayanti',
          type: 'major',
          descriptionOr: 'ମାଘ ଶୁକ୍ଳ ସପ୍ତମୀରେ ଅମରକଣ୍ଟକ, ଜବଲପୁର ଓ ନର୍ମଦାପୁରମରେ ଜୀବନଦାୟିନୀ ମା’ ନର୍ମଦାଙ୍କ ଆବିର୍ଭାବ ଉତ୍ସବ।',
          descriptionHi: 'माघ शुक्ल सप्तमी को अमरकंटक, जबलपुर व नर्मदापुरम में जीवनदायिनी माँ नर्मदा का पावन प्राकट्योत्सव।',
          descriptionEn: 'Auspicious birth celebration of sacred River Narmada honored across Madhya Pradesh on Magha Shukla Saptami.',
          isGovernmentHoliday: false,
        });
      }
    }
  }

  // 2. Fixed-Date Official State Foundation, Historical & Public Holidays (Zero Cross-State Mixing)
  if (stateEn === 'Uttar Pradesh') {
    addFixed(
      0,
      24,
      'up_diwas',
      'ଉତ୍ତରପ୍ରଦେଶ ଦିବସ (ରାଜ୍ୟ ସ୍ଥାପନା ଦିବସ)',
      'उत्तर प्रदेश दिवस (राज्य स्थापना दिवस)',
      'Uttar Pradesh Diwas (Foundation Day)',
      '୨୪ ଜାନୁଆରୀ ୧୯୫୦ ଉତ୍ତରପ୍ରଦେଶ ରାଜ୍ୟ ନାମକରଣ ଓ ପ୍ରତିଷ୍ଠା ଦିବସ।',
      '24 जनवरी 1950 उत्तर प्रदेश राज्य स्थापना दिवस।',
      'Commemorates the historic creation of Uttar Pradesh State on January 24, 1950.',
      false
    );
  }

  if (stateEn === 'Himachal Pradesh') {
    addFixed(
      0,
      25,
      'hp_statehood_day',
      'ହିମାଚଳ ପ୍ରଦେଶ ପୂର୍ଣ୍ଣ ରାଜ୍ୟତ୍ୱ ଦିବସ',
      'हिमाचल प्रदेश पूर्ण राज्यत्व दिवस',
      'Himachal Pradesh Statehood Day',
      '୨୫ ଜାନୁଆରୀ ୧୯୭୧ ହିମାଚଳ ପ୍ରଦେଶ ଭାରତର ୧୮ତମ ପୂର୍ଣ୍ଣ ରାଜ୍ୟ ପ୍ରାପ୍ତି ଦିବସ (ସରକାରୀ ଛୁଟି)।',
      '25 जनवरी 1971 हिमाचल प्रदेश पूर्ण राज्यत्व प्राप्ति दिवस (राजकीय अवकाश)।',
      'Official Himachal Pradesh State Holiday marking full statehood attained on January 25, 1971.',
      true
    );
  }

  if (stateEn === 'Bihar') {
    addFixed(
      3,
      23,
      'veer_kunwar_singh_jayanti',
      'ବାବୁ ବୀର କୁଁୱର ସିଂହ ବିଜୟୋତ୍ସବ (ବିହାର ସରକାରୀ ଛୁଟି)',
      'बाबू वीर कुँवर सिंह विजयोत्सव (बिहार राजकीय अवकाश)',
      'Babu Veer Kunwar Singh Vijayotsav',
      '୧୮୫୭ ସ୍ୱାଧୀନତା ସଂଗ୍ରାମର ଅମର ମହାନାୟକ ବାବୁ ବୀର କୁଁୱର ସିଂହଙ୍କ ବିଜୟ ଦିବସ (ବିହାର ସରକାରୀ ଛୁଟି)।',
      '1857 संग्राम के महानायक बाबू वीर कुँवर सिंह का पावन विजयोत्सव दिवस (बिहार राजकीय अवकाश)।',
      'Official Bihar State Holiday honoring 1857 freedom hero Babu Veer Kunwar Singh.',
      true
    );
  }

  if (stateEn === 'Jharkhand') {
    addFixed(
      5,
      30,
      'hul_diwas',
      'ହୁଲ ଦିବସ (ସିଧୋ-କାନ୍ହୁ କ୍ରାନ୍ତି ଦିବସ)',
      'हूल दिवस (सिदो-कान्हू संथाल क्रांति दिवस)',
      'Hul Diwas (Santhal Rebellion Day)',
      '୩୦ ଜୁନ ୧୮୫୫ ସିଧୋ-କାନ୍ହୁ ମୁର୍ମୁଙ୍କ ନେତୃତ୍ୱରେ ଐତିହାସିକ ସାନ୍ତାଳ ହୁଲ କ୍ରାନ୍ତି ସ୍ମରଣ ଦିବସ।',
      '30 जून 1855 अमर बलिदानी सिदो-कान्हू मुर्मू के ऐतिहासिक संथाल हूल विद्रोह की स्मृति दिवस।',
      'Commemorates the 1855 Santhal Hul uprising led by Sidhu & Kanhu Murmu in Jharkhand.',
      false
    );
  }

  if (inStates(stateEn, ['Punjab', 'Haryana'])) {
    addFixed(
      6,
      31,
      'udham_singh_martyrdom',
      'ଶହୀଦ ଉଧମ ସିଂହ ବଳିଦାନ ଦିବସ',
      'शहीद उधम सिंह बलिदान दिवस',
      'Shaheed Udham Singh Martyrdom Day',
      '୩୧ ଜୁଲାଇ ୧୯୪୦ ଜାଲିଆନୱାଲା ବାଗ ବୀର ପ୍ରତିଶୋଧକାରୀ ଅମର ଶହୀଦ ଉଧମ ସିଂହଙ୍କ ଶହୀଦୀ ଦିବସ।',
      '31 जुलाई 1940 अमर क्रांतिकारी शहीद उधम सिंह जी का पावन बलिदान दिवस।',
      'Tribute to revolutionary freedom fighter Shaheed Udham Singh (martyred July 31, 1940).',
      stateEn === 'Haryana'
    );
  }

  if (stateEn === 'Haryana') {
    addFixed(
      8,
      23,
      'haryana_heroes_day',
      'ହରିୟାଣା ବୀର ଶହୀଦୀ ଦିବସ (ରାଓ ତୁଳାରାମ ସ୍ମୃତି)',
      'हरियाणा वीर एवं शहीदी दिवस (राव तुलाराम स्मृति दिवस)',
      "Haryana Heroes' Martyrdom Day",
      'ରାଓ ତୁଳାରାମ ଜୀ ଓ ହରିୟାଣାର ବୀର ଶହୀଦମାନଙ୍କ ସ୍ମୃତିରେ ୨୩ ସେପ୍ଟେମ୍ବର ରାଜ୍ୟ ସରକାରୀ ଛୁଟି।',
      'राव तुलाराम जी एवं हरियाणा के अमर वीर शहीदों की स्मृति में 23 सितंबर राजकीय अवकाश।',
      'Official Haryana State Holiday honoring Rao Tula Ram & Haryana war heroes (Sep 23).',
      true
    );
  }

  if (stateEn === 'Jammu and Kashmir') {
    addFixed(
      8,
      23,
      'maharaja_hari_singh_jayanti',
      'ମହାରାଜା ହରି ସିଂହ ଜୀ ଜୟନ୍ତୀ',
      'महाराजा हरि सिंह जी जयंती (राजकीय अवकाश)',
      'Maharaja Hari Singh Ji Jayanti',
      '୨୩ ସେପ୍ଟେମ୍ବର ଜମ୍ମୁ ଓ କାଶ୍ମୀର କେନ୍ଦ୍ରଶାସିତ ପ୍ରଦେଶରେ ମହାରାଜା ହରି ସିଂହ ଜୟନ୍ତୀ ସରକାରୀ ଛୁଟି।',
      '23 सितंबर जम्मू-कश्मीर केंद्रशासित प्रदेश में महाराजा हरि सिंह जयंती का राजकीय अवकाश।',
      'Official Jammu and Kashmir UT Gazetted Holiday commemorating Maharaja Hari Singh birth anniversary.',
      true
    );

    addFixed(
      9,
      26,
      'jk_accession_day',
      'ଜମ୍ମୁ-କାଶ୍ମୀର ଭାରତୀୟ ସଂଘ ମିଶ୍ରଣ ଦିବସ',
      'जम्मू-कश्मीर विलय दिवस (राजकीय अवकाश)',
      'Accession Day (Jammu and Kashmir)',
      '୨୬ ଅକ୍ଟୋବର ୧୯୪୭ ଜମ୍ମୁ ଓ କାଶ୍ମୀର ଭାରତୀୟ ସଂଘରେ ମିଶ୍ରଣର ଐତିହାସିକ ଦିବସ (ସରକାରୀ ଛୁଟି)।',
      '26 अक्टूबर 1947 जम्मू-कश्मीर के भारतीय संघ में ऐतिहासिक विलय का राजकीय अवकाश दिवस।',
      'Official Jammu and Kashmir UT Gazetted Holiday commemorating Accession Day (Oct 26, 1947).',
      true
    );
  }

  if (stateEn === 'Punjab') {
    addFixed(
      8,
      28,
      'bhagat_singh_jayanti',
      'ଶହୀଦ-ଏ-ଆଜମ ଭଗତ ସିଂହ ଜନ୍ମ ଜୟନ୍ତୀ',
      'शहीद-ए-आज़म भगत सिंह जन्म जयंती',
      'Shaheed Bhagat Singh Jayanti',
      '୨୮ ସେପ୍ଟେମ୍ବର ୧୯୦୭ ପଞ୍ଜାବର ବୀର ସୁପୁତ୍ର ଶହୀଦ ଭଗତ ସିଂହଙ୍କ ଜନ୍ମ ଜୟନ୍ତୀ।',
      '28 सितंबर 1907 पंजाब के अमर क्रांतिकारी शहीद-ए-आज़म भगत सिंह की पावन जन्म जयंती।',
      'Birth anniversary of Punjab revolutionary hero Shaheed-e-Azam Bhagat Singh (Sep 28).',
      false
    );
  }

  if (stateEn === 'Ladakh') {
    addFixed(
      9,
      31,
      'ladakh_ut_day',
      'ଲଦାଖ କେନ୍ଦ୍ରଶାସିତ ପ୍ରଦେଶ ଗଠନ ଦିବସ',
      'लद्दाख केंद्रशासित प्रदेश स्थापना दिवस',
      'Ladakh UT Formation Day',
      '୩୧ ଅକ୍ଟୋବର ୨୦୧୯ ଲଦାଖ କେନ୍ଦ୍ରଶାସିତ ପ୍ରଦେଶ ଗଠନ ଦିବସ।',
      '31 अक्टूबर 2019 लद्दाख केंद्रशासित प्रदेश गठन दिवस।',
      'Commemorates the formation of Union Territory of Ladakh on October 31, 2019.',
      false
    );
  }

  if (inStates(stateEn, ['Chandigarh', 'Delhi'])) {
    addFixed(
      10,
      24,
      'guru_tegh_bahadur_martyrdom',
      'ଶ୍ରୀ ଗୁରୁ ତେଗ ବାହାଦୁର ଜୀ ଶହୀଦୀ ଦିବସ',
      'श्री गुरु तेग बहादुर जी शहीदी दिवस',
      'Guru Tegh Bahadur Ji Martyrdom Day',
      'ଧର୍ମ ଓ ମାନବତା ରକ୍ଷା ପାଇଁ ନବମ ଶିଖ ଗୁରୁ ଶ୍ରୀ ଗୁରୁ ତେଗ ବାହାଦୁର ଜୀଙ୍କ ସର୍ବୋଚ୍ଚ ବଳିଦାନ ଦିବସ।',
      'धर्म, सत्य व मानवता की रक्षा हेतु नवम गुरु श्री गुरु तेग बहादुर जी का पावन बलिदान दिवस।',
      'Martyrdom Day of Ninth Sikh Guru Sri Guru Tegh Bahadur Ji (Nov 24).',
      stateEn === 'Chandigarh'
    );
  }

  if (stateEn === 'Chhattisgarh') {
    addFixed(
      11,
      18,
      'guru_ghasidas_jayanti',
      'ସନ୍ଥ ଗୁରୁ ଘାସିଦାସ ଜୟନ୍ତୀ (ଛତିଶଗଡ଼ ସରକାରୀ ଛୁଟି)',
      'संत गुरु घासीदास जयंती (छत्तीसगढ़ राजकीय अवकाश)',
      'Guru Ghasidas Jayanti',
      '୧୮ ଡିସେମ୍ବର ସତନାମ ପନ୍ଥ ପ୍ରବର୍ତ୍ତକ ସନ୍ଥ ଗୁରୁ ଘାସିଦାସ ଜୀଙ୍କ ଜୟନ୍ତୀ — ଛତିଶଗଡ଼ ସରକାରୀ ଛୁଟି।',
      '18 दिसंबर सतनाम पंथ प्रवर्तक संत शिरोमणि गुरु घासीदास जी की जयंती — छत्तीसगढ़ राजकीय अवकाश।',
      'Official Chhattisgarh State Holiday celebrating Saint Guru Ghasidas Ji birth anniversary (Dec 18).',
      true
    );
  }
}
