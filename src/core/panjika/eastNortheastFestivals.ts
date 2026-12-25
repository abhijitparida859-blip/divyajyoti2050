import type { StateFestivalContext } from './indianStateFestivals';
import type { StateFestivalHelpers } from './northCentralFestivals';
import type { DynamicOdiaDayInfo } from './odia_calendar_engine';
import { isTibetanDay } from './tibetanCalendar';

export const EAST_NORTHEAST_STATES: readonly string[] = [
  'West Bengal',
  'Assam',
  'Tripura',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Sikkim',
  'Arunachal Pradesh',
  'Andaman and Nicobar Islands',
] as const;

function inStates(stateEn: string, allowed: readonly string[]): boolean {
  return allowed.includes(stateEn);
}

/** Saga Dawa: the full moon of the fourth Tibetan month (Sikkim's list: 31 May 2026, 18 June 2027). */
export const sagaDawa = (isGovernmentHoliday: boolean): DynamicOdiaDayInfo['festivals'][number] => ({
  id: 'saga_dawa',
  nameOr: 'ସାଗା ଦାୱା (ବୁଦ୍ଧଙ୍କ ଜନ୍ମ, ବୋଧି ଓ ନିର୍ବାଣ ଦିବସ)',
  nameHi: 'सागा दावा (बुद्ध के जन्म, बोधि व निर्वाण का दिन)',
  nameEn: 'Saga Dawa',
  type: 'major',
  descriptionOr: 'ତିବ୍ବତୀ ପଞ୍ଚାଙ୍ଗର ଚତୁର୍ଥ ମାସର ପୂର୍ଣ୍ଣିମା; ଭଗବାନ ବୁଦ୍ଧଙ୍କ ଜନ୍ମ, ବୋଧିଲାଭ ଓ ମହାପରିନିର୍ବାଣ ସ୍ମରଣରେ ମଠରେ ପୂଜା।',
  descriptionHi: 'तिब्बती पंचांग के चौथे महीने की पूर्णिमा; भगवान बुद्ध के जन्म, बोधि और महापरिनिर्वाण की याद में मठों में पूजा।',
  descriptionEn: 'Full moon of the fourth month of the Tibetan calendar: prayers for the birth, awakening and passing of Lord Buddha.',
  isGovernmentHoliday,
});

/**
 * Adds authentic regional festivals, vratas, state foundation days, and gazetted/public
 * holidays for all 10 non-Odisha East, Northeast & Islands States/UTs without cross-state leakage.
 */
export function addEastNortheastStateFestivals(
  ctx: StateFestivalContext,
  helpers: StateFestivalHelpers,
  festivals: DynamicOdiaDayInfo['festivals']
): void {
  const {
    stateEn,
    localMonth,
    localDay,
    weekday,
    solarRashiIdx,
    odiaSolarDay,
    isTomorrowMakaraSankranti,
    isTomorrowMeshaSankranti,
    lunarMonthId,
    isAdhikaMasa,
    isShukla,
    isShuklaPratipadaToday,
  } = ctx;

  if (!inStates(stateEn, EAST_NORTHEAST_STATES)) {
    return;
  }

  const pushUnique = (item: DynamicOdiaDayInfo['festivals'][number]): void => {
    if (!festivals.some((f) => f.id === item.id)) {
      festivals.push(item);
    }
  };

  const { isTithiToday, isPurnimaToday, addFixed } = helpers;

  // Buddhist festivals: days of the Tibetan calendar, never of a Hindu month (tibetanCalendar.ts)
  const tibetan = (month: number, day: number) =>
    ctx.localYear !== undefined && isTibetanDay({ year: ctx.localYear, month: localMonth, day: localDay }, month, day);
  if (inStates(stateEn, ['Sikkim', 'Arunachal Pradesh']) && tibetan(1, 1)) {
    pushUnique({
      id: 'losar_tibetan',
      nameOr: 'ଲୋସାର (ହିମାଳୟୀ ବୌଦ୍ଧ ନବବର୍ଷ)',
      nameHi: 'लोसार (तिब्बती / मोनपा नववर्ष)',
      nameEn: 'Losar (Tibetan / Monpa New Year)',
      type: 'major',
      descriptionOr: 'ସିକ୍କିମ ଓ ଅରୁଣାଚଳ ପ୍ରଦେଶର ତୱାଙ୍ଗ-ବୋମଡିଲାରେ ମହାସମାରୋହରେ ପାଳିତ ହିମାଳୟୀ ନବବର୍ଷ ଲୋସାର (ସରକାରୀ ଛୁଟି)।',
      descriptionHi: 'सिक्किम तथा अरुणाचल प्रदेश के तवांग-बोमडिला में हर्षोल्लास से मनाया जाने वाला हिमालयी नववर्ष लोसार (राजकीय अवकाश)।',
      descriptionEn: 'Official State Holiday in Sikkim & Arunachal Pradesh celebrating the traditional Himalayan Losar New Year.',
      isGovernmentHoliday: true,
    });
  }
  if (stateEn === 'Sikkim' && tibetan(1, 15)) {
    pushUnique({
      id: 'bhumchu',
      nameOr: 'ଭୁମଚୁ ଉତ୍ସବ (ତାଶିଡିଙ୍ଗ ମଠ ପବିତ୍ର କଳସ ଦର୍ଶନ)',
      nameHi: 'भुमचु महोत्सव (ताशिडिंग मठ पवित्र कलश दर्शन)',
      nameEn: 'Bhumchu Festival (Tashiding Monastery)',
      type: 'puja',
      descriptionOr: 'ପଶ୍ଚିମ ସିକ୍କିମର ପବିତ୍ର ତାଶିଡିଙ୍ଗ ମଠରେ ଫାଲଗୁନ ପୂର୍ଣ୍ଣିମାରେ ପବିତ୍ର ଭୁମଚୁ ଜଳକଳସ ଉନ୍ମୋଚନ ଉତ୍ସବ।',
      descriptionHi: 'पश्चिम सिक्किम के पावन ताशिडिंग मठ में फाल्गुन पूर्णिमा पर पवित्र भुमचु जल कलश उत्सव।',
      descriptionEn: 'Sacred sacred-water vase opening ceremony celebrated at Tashiding Monastery in Sikkim on Phalguna Purnima.',
      isGovernmentHoliday: false,
    });
  }
  if (inStates(stateEn, ['Sikkim', 'Arunachal Pradesh']) && tibetan(4, 15)) {
    pushUnique(sagaDawa(stateEn === 'Sikkim'));
  }
  if (stateEn === 'Sikkim' && tibetan(6, 4)) {
    pushUnique({
      id: 'drukpa_tshechi',
      nameOr: 'ଦ୍ରୁକପା ଛେଚି (ବୁଦ୍ଧ ପ୍ରଥମ ଧର୍ମୋପଦେଶ ଦିବସ)',
      nameHi: 'द्रुकपा छेची (प्रथम धर्मचक्र प्रवर्तन दिवस)',
      nameEn: 'Drukpa Tshechi',
      type: 'major',
      descriptionOr: 'ସାରନାଥରେ ଭଗବାନ ବୁଦ୍ଧଙ୍କ ପ୍ରଥମ ଚତୁରାର୍ଯ୍ୟ ସତ୍ୟ ଧର୍ମୋପଦେଶ ସ୍ମୃତିରେ ସିକ୍କିମର ପବିତ୍ର ଦ୍ରୁକପା ଛେଚି (ସରକାରୀ ଓ ବ୍ୟାଙ୍କ ଛୁଟି)।',
      descriptionHi: 'सारनाथ में भगवान बुद्ध के प्रथम धर्मचक्र प्रवर्तन की स्मृति में सिक्किम का पावन द्रुकपा छेची पर्व (राजकीय एवं बैंक अवकाश)।',
      descriptionEn: 'Official Sikkim State & Bank Holiday commemorating Lord Buddha first sermon of the Four Noble Truths.',
      isGovernmentHoliday: true,
    });
  }
  if (stateEn === 'Sikkim' && tibetan(7, 15)) {
    pushUnique({
      id: 'pang_lhabsol',
      nameOr: 'ପାଙ୍ଗ ଳାବସୋଲ (କାଞ୍ଚନଜଙ୍ଘା ପୂଜା ଉତ୍ସବ)',
      nameHi: 'पांग ल्हाबसोल (कंचनजंगा पूजा महापर्व)',
      nameEn: 'Pang Lhabsol',
      type: 'major',
      descriptionOr: 'ସିକ୍କିମର ରକ୍ଷକ ଦେବତା ମାଉଣ୍ଟ କାଞ୍ଚନଜଙ୍ଘାଙ୍କ ବନ୍ଦନା ଓ ପବିତ୍ର ଭାତୃତ୍ୱ ପର୍ବ ପାଙ୍ଗ ଳାବସୋଲ (ସରକାରୀ ଓ ବ୍ୟାଙ୍କ ଛୁଟି)।',
      descriptionHi: 'सिक्किम के संरक्षक पर्वत देव माउंट कंचनजंगा की वंदना एवं पवित्र बंधुत्व महापर्व पांग ल्हाबसोल (राजकीय एवं बैंक अवकाश)।',
      descriptionEn: 'Official Sikkim State & Bank Holiday honoring guardian deity Mount Khangchendzonga with warrior Cham dances.',
      isGovernmentHoliday: true,
    });
  }
  if (stateEn === 'Sikkim' && tibetan(9, 22)) {
    pushUnique({
      id: 'lhabab_duchen',
      nameOr: 'ଳାବବ ଦୁଚେନ୍ (ବୁଦ୍ଧ ଅବତରଣ ଦିବସ)',
      nameHi: 'ल्हाबब दुचेन (बुद्ध अवतरण दिवस)',
      nameEn: 'Lhabab Duchen',
      type: 'major',
      descriptionOr: 'ତୁଷିତ ସ୍ୱର୍ଗରୁ ପୃଥିବୀକୁ ଭଗବାନ ବୁଦ୍ଧଙ୍କ ପବିତ୍ର ଅବତରଣ ସ୍ମୃତିରେ ସିକ୍କିମର ଳାବବ ଦୁଚେନ୍ ପର୍ବ (ସରକାରୀ ଛୁଟି)।',
      descriptionHi: 'भगवान बुद्ध के पावन अवतरण की स्मृति में सिक्किम का पवित्र बौद्ध पर्व ल्हाबब दुचेन (राजकीय अवकाश)।',
      descriptionEn: 'Official Sikkim State Holiday marking Lord Buddha sacred descent from the celestial realm.',
      isGovernmentHoliday: true,
    });
  }
  if (stateEn === 'Sikkim' && tibetan(11, 1)) {
    pushUnique({
      id: 'losoong_namsoong',
      nameOr: 'ଲୋସୁଙ୍ଗ / ନାମସୁଙ୍ଗ (ସିକ୍କିମ ନବବର୍ଷ ଓ ଫସଲ ଉତ୍ସବ)',
      nameHi: 'लोसूंग / नामसूंग (सिक्किम नववर्ष महापर्व)',
      nameEn: 'Losoong / Namsoong (Sikkim New Year)',
      type: 'major',
      descriptionOr: 'ଭୁଟିଆ ଓ ଲେପ୍ଚା ସମୁଦାୟଙ୍କ ସିକ୍କିମ କୃଷି ନବବର୍ଷ ଲୋସୁଙ୍ଗ-ନାମସୁଙ୍ଗ, ଚାମ୍ ନୃତ୍ୟ ଓ ଆନନ୍ଦ ଉତ୍ସବ (ସରକାରୀ ଛୁଟି)।',
      descriptionHi: 'सिक्किम के भूटिया व लेप्चा समुदायों का प्रमुख नववर्ष व फसल महापर्व लोसूंग-नामसूंग (राजकीय अवकाश)।',
      descriptionEn: 'Official Sikkim State Holiday celebrating the Bhutia-Lepcha harvest New Year Losoong & Namsoong.',
      isGovernmentHoliday: true,
    });
  }

  // 1. Astronomical Solar Observances (1900-2150+)
  if (isTomorrowMakaraSankranti && stateEn === 'Assam') {
    pushUnique({
      id: 'uruka',
      nameOr: 'ଉରୁକା (ମାଘ ବିହୁ ପୂର୍ବରାତ୍ରି ଭୋଜି)',
      nameHi: 'उरुका (माघ बिहू पूर्वसंध्या भोज)',
      nameEn: 'Uruka (Magh Bihu Eve Feast)',
      type: 'major',
      descriptionOr: 'ଭୋଗାଲି (ମାଘ) ବିହୁ ପୂର୍ବରାତ୍ରିରେ ଆସାମର ପାରମ୍ପରିକ ଉରୁକା ସମୂହ ଭୋଜି ଓ ଭେଲାଘର ନିର୍ମାଣ।',
      descriptionHi: 'भोगाली (माघ) बिहू की पूर्व संध्या पर असम का पारंपरिक उरुका सामूहिक भोज एवं भेलाघर परंपरा।',
      descriptionEn: 'Traditional Assamese community feast night and Bhelaghar celebration on the eve of Magh Bihu.',
      isGovernmentHoliday: false,
    });
  }

  if (isTomorrowMeshaSankranti) {
    if (inStates(stateEn, ['West Bengal', 'Tripura'])) {
      pushUnique({
        id: 'charak_puja',
        nameOr: 'ଚଡ଼କ ପୂଜା ଓ ଗାଜନ (ଚୈତ୍ର ସଂକ୍ରାନ୍ତି)',
        nameHi: 'चड़क पूजा एवं गाजन (चैत्र संक्रांति)',
        nameEn: 'Charak Puja & Gajan (Chaitra Sankranti)',
        type: 'major',
        descriptionOr: 'ବଙ୍ଗଳା ବର୍ଷର ଶେଷ ଦିନ ଚୈତ୍ର ସଂକ୍ରାନ୍ତିରେ ଭଗବାନ ଶିବଙ୍କ ପାରମ୍ପରିକ ଚଡ଼କ ପୂଜା ଓ ଗାଜନ ମହୋତ୍ସବ।',
        descriptionHi: 'बंगाली वर्ष के अंतिम दिवस चैत्र संक्रांति पर भगवान शिव की पारंपरिक चड़क पूजा एवं गाजन उत्सव।',
        descriptionEn: 'Traditional Bengali Shaiva folk festival Charak Puja & Gajan on Chaitra Sankranti eve of Poila Boishakh.',
        isGovernmentHoliday: stateEn === 'Tripura',
      });
    } else if (stateEn === 'Assam') {
      pushUnique({
        id: 'goru_bihu',
        nameOr: 'ଗୋରୁ ବିହୁ (ରୋଙ୍ଗାଲି ବିହୁ ପ୍ରଥମ ଦିବସ)',
        nameHi: 'गोरु बिहू (रोंगाली बिहू प्रथम दिवस)',
        nameEn: 'Goru Bihu (Rongali Bihu Day 1)',
        type: 'major',
        descriptionOr: 'ଚୈତ୍ର ସଂକ୍ରାନ୍ତିରେ ଆସାମର ରୋଙ୍ଗାଲି (ବୋହାଗ) ବିହୁ ପ୍ରଥମ ଦିବସ — ଗୋ-ସମ୍ପଦର ହଳଦୀ-ମାହ ସ୍ନାନ ଓ ସମ୍ମାନ (ସରକାରୀ ଛୁଟି)।',
        descriptionHi: 'चैत्र संक्रांति पर असम के रोंगाली (बोहाग) बिहू का प्रथम दिवस — कृषि पशुधन स्नान एवं वंदना (राजकीय अवकाश)।',
        descriptionEn: 'First day of Assam Rongali Bihu dedicated to bathing and honoring cattle on Chaitra Sankranti (State Holiday).',
        isGovernmentHoliday: true,
      });
    }
  }

  // Tripura Garia Puja: 7th day of Boishakh (Mesha solar month)
  if (stateEn === 'Tripura' && solarRashiIdx === 0 && odiaSolarDay === 7) {
    pushUnique({
      id: 'garia_puja',
      nameOr: 'ଗରିଆ ପୂଜା (ତ୍ରିପୁରା ପାରମ୍ପରିକ ମହୋତ୍ସବ)',
      nameHi: 'गरिया पूजा (त्रिपुरा राजकीय पर्व)',
      nameEn: 'Garia Puja (Tripura)',
      type: 'major',
      descriptionOr: 'ବୈଶାଖ ମାସର ସପ୍ତମ ଦିବସରେ ତ୍ରିପୁରାର ପ୍ରମୁଖ ଲୋକଦେବତା ବାବା ଗରିଆଙ୍କ ପୂଜା ଓ ଗରିଆ ନୃତ୍ୟ (ସରକାରୀ ଛୁଟି)।',
      descriptionHi: 'बैसाख मास के सप्तम दिवस पर त्रिपुरा के प्रमुख लोकदेवता बाबा गरिया की पूजा एवं गरिया नृत्य (राजकीय अवकाश)।',
      descriptionEn: 'Official Tripura State Holiday celebrating Baba Garia on the seventh day of Boishakh for harvest prosperity.',
      isGovernmentHoliday: true,
    });
  }

  // Assam Ambubachi Mela Begins: 7th day of Ashar (Mithuna solar month, around June 22)
  if (stateEn === 'Assam' && solarRashiIdx === 2 && odiaSolarDay === 7) {
    pushUnique({
      id: 'ambubachi_mela',
      nameOr: 'ଅମ୍ବୁବାଚୀ ମେଳା ଆରମ୍ଭ (ମା’ କାମାକ୍ଷା ଶକ୍ତିପୀଠ)',
      nameHi: 'अंबुबाची मेला प्रारंभ (माँ कामाख्या शक्तिपीठ)',
      nameEn: 'Ambubachi Mela Begins (Kamakhya Temple)',
      type: 'major',
      descriptionOr: 'ଗୁଆହାଟୀ ନୀଳାଚଳ ପର୍ବତସ୍ଥିତ ମା’ କାମାକ୍ଷା ଶକ୍ତିପୀଠରେ ଆଷାଢ଼ ସପ୍ତମ ଦିବସରୁ ପବିତ୍ର ଅମ୍ବୁବାଚୀ ମେଳା ପ୍ରାରମ୍ଭ।',
      descriptionHi: 'गुवाहाटी नीलाचल पर्वत स्थित माँ कामाख्या शक्तिपीठ में आषाढ़ सप्तम दिवस से पावन अंबुबाची महामेला प्रारंभ।',
      descriptionEn: 'Sacred annual Ambubachi Mela commencing at Maa Kamakhya Shakti Peetha atop Nilachal Hill in Guwahati.',
      isGovernmentHoliday: false,
    });
  }

  // 2. Dynamic Lunar Regional Festivals (strictly Nija Masa, 1900-2150+)
  if (!isAdhikaMasa) {
    // Jyestha
    if (lunarMonthId === 'jyestha') {
      if (stateEn === 'West Bengal' && isPurnimaToday()) {
        pushUnique({
          id: 'snan_yatra_bengal',
          nameOr: 'ସ୍ନାନ ଯାତ୍ରା — ମହେଶ ଓ ମାୟାପୁର (ଜ୍ୟେଷ୍ଠ ପୂର୍ଣ୍ଣିମା)',
          nameHi: 'स्नान यात्रा — महेश एवं मायापुर (ज्येष्ठ पूर्णिमा)',
          nameEn: 'Snan Yatra (Mahesh & Mayapur)',
          type: 'puja',
          descriptionOr: 'ପଶ୍ଚିମବଙ୍ଗର ଐତିହାସିକ ମହେଶ ଓ ଶ୍ରୀଧାମ ମାୟାପୁରରେ ଭଗବାନ ଜଗନ୍ନାଥଙ୍କ ପବିତ୍ର ଦେବସ୍ନାନ ପୂର୍ଣ୍ଣିମା ଉତ୍ସବ।',
          descriptionHi: 'पश्चिम बंगाल के ऐतिहासिक महेश एवं श्रीधाम मायापुर में भगवान जगन्नाथ जी का पावन स्नान यात्रा महोत्सव।',
          descriptionEn: 'Historic Snan Yatra bathing festival of Lord Jagannath celebrated at Mahesh (Serampore) and Mayapur in Bengal.',
          isGovernmentHoliday: false,
        });
      }
    }

    // Asadha
    if (lunarMonthId === 'asadha') {
      // Kharchi Puja keeps the second day when Ashtami is at two sunrises (Tripura holiday list: 22 July 2026).
      const isKharchiDay =
        isShukla &&
        ((ctx.tithiNumber === 8 && ctx.nextSunriseTithiNumber !== 8) ||
          (ctx.tithiNumber === 7 && ctx.nextSunriseTithiNumber === 9));
      if (stateEn === 'Tripura' && isKharchiDay) {
        pushUnique({
          id: 'kharchi_puja',
          nameOr: 'ଖର୍ଚ୍ଚୀ ପୂଜା (ଚତୁର୍ଦ୍ଦଶ ଦେବତା ମହୋତ୍ସବ)',
          nameHi: 'खर्ची पूजा (चौदह देवता महापर्व)',
          nameEn: 'Kharchi Puja (Fourteen Deities Festival)',
          type: 'major',
          descriptionOr: 'ଆଗରତାଲା ପୁରୁଣା ହାବେଳୀରେ ଆଷାଢ଼ ଶୁକ୍ଳ ଅଷ୍ଟମୀରୁ ଚତୁର୍ଦ୍ଦଶ ଦେବତାଙ୍କ ସପ୍ତାହବ୍ୟାପୀ ଖର୍ଚ୍ଚୀ ପୂଜା (ସରକାରୀ ଛୁଟି)।',
          descriptionHi: 'अगरतला चतुर्दश देवता मंदिर में आषाढ़ शुक्ल अष्टमी पर त्रिपुरा की पावन खर्ची पूजा (राजकीय अवकाश)।',
          descriptionEn: 'Official Tripura State Holiday inaugurating week-long Kharchi Puja of the Fourteen Guardian Deities.',
          isGovernmentHoliday: true,
        });
      }
      if (stateEn === 'West Bengal' && isShukla && isTithiToday(10)) {
        pushUnique({
          id: 'ulta_rath',
          nameOr: 'ଉଲ୍ଟା ରଥ ଯାତ୍ରା (ବାହୁଡ଼ା ରଥ)',
          nameHi: 'उल्टा रथ यात्रा (वापसी रथ)',
          nameEn: 'Ulta Rath Yatra',
          type: 'puja',
          descriptionOr: 'ଆଷାଢ଼ ଶୁକ୍ଳ ଦଶମୀରେ ପଶ୍ଚିମବଙ୍ଗର ମହେଶ, ମହିଷାଦଳ ଓ କଲିକତାରେ ଭଗବାନ ଜଗନ୍ନାଥଙ୍କ ଉଲ୍ଟା ରଥ ଯାତ୍ରା।',
          descriptionHi: 'आषाढ़ शुक्ल दशमी पर पश्चिम बंगाल के महेश, महिषादल व कोलकाता में भगवान जगन्नाथ की वापसी उल्टा रथ यात्रा।',
          descriptionEn: 'Return chariot procession (Ulta Rath Yatra) of Lord Jagannath observed across West Bengal on Asadha Shukla 10.',
          isGovernmentHoliday: false,
        });
      }
    }

    // Bhadraba
    if (lunarMonthId === 'bhadraba') {
      if (stateEn === 'Assam' && !isShukla && isTithiToday(20)) {
        pushUnique({
          id: 'madhavdeva_tithi',
          nameOr: 'ଶ୍ରୀଶ୍ରୀ ମାଧବଦେବ ତିଥି (ତିରୋଭାବ ଦିବସ)',
          nameHi: 'श्रीश्री माधवदेव तिथि (तिरोभाव दिवस)',
          nameEn: 'Tithi of Sri Sri Madhavdeva',
          type: 'major',
          descriptionOr: 'ଆସାମର ମହାପୁରୁଷ ବୈଷ୍ଣବ ସନ୍ଥ ଶ୍ରୀଶ୍ରୀ ମାଧବଦେବଙ୍କ ପବିତ୍ର ତିରୋଭାବ ତିଥି — ନାମଘର କୀର୍ତ୍ତନ (ସରକାରୀ ଛୁଟି)।',
          descriptionHi: 'असम के महान वैष्णव संत महापुरुष श्रीश्री माधवदेव की पावन तिरोभाव तिथि एवं नामघर कीर्तन (राजकीय अवकाश)।',
          descriptionEn: 'Official Assam State Holiday commemorating the sacred Tirobhav Tithi of Vaishnava saint Sri Sri Madhavdeva.',
          isGovernmentHoliday: true,
        });
      }
      if (stateEn === 'Assam' && isShukla && isTithiToday(2)) {
        pushUnique({
          id: 'sankardeva_tithi',
          nameOr: 'ଶ୍ରୀମନ୍ତ ଶଙ୍କରଦେବ ତିଥି (ତିରୋଭାବ ଦିବସ)',
          nameHi: 'श्रीमंत शंकरदेव तिथि (तिरोभाव दिवस)',
          nameEn: 'Tithi of Srimanta Sankardeva',
          type: 'major',
          descriptionOr: 'ଆସାମର ଏକଶରଣ ନାମଧର୍ମ ପ୍ରବର୍ତ୍ତକ ମହାପୁରୁଷ ଶ୍ରୀମନ୍ତ ଶଙ୍କରଦେବଙ୍କ ତିରୋଭାବ ତିଥି ଓ ସତ୍ରୀୟା କୀର୍ତ୍ତନ (ସରକାରୀ ଛୁଟି)।',
          descriptionHi: 'असम के एकशरण नामधर्म प्रवर्तक महापुरुष श्रीमंत शंकरदेव की पावन तिरोभाव तिथि एवं नाम-प्रसंग (राजकीय अवकाश)।',
          descriptionEn: 'Official Assam State Holiday observing the sacred Tirobhav Tithi of Mahapurusha Srimanta Sankardeva.',
          isGovernmentHoliday: true,
        });
      }
      if (stateEn === 'Sikkim' && isShukla && isTithiToday(14)) {
        pushUnique({
          id: 'indrajatra_sikkim',
          nameOr: 'ଇନ୍ଦ୍ରଯାତ୍ରା (ସିକ୍କିମ ନେୱାର ପର୍ବ)',
          nameHi: 'इंद्रजात्रा (सिक्किम राजकीय पर्व)',
          nameEn: 'Indrajatra (Sikkim)',
          type: 'major',
          descriptionOr: 'ଭାଦ୍ରବ ଶୁକ୍ଳ ଚତୁର୍ଦ୍ଦଶୀରେ ସିକ୍କିମର ପାରମ୍ପରିକ ଇନ୍ଦ୍ରଯାତ୍ରା, ୟେନ୍ୟା ପୁନ୍ହି ଓ ସାଂସ୍କୃତିକ ଶୋଭାଯାତ୍ରା (ସରକାରୀ ଛୁଟି)।',
          descriptionHi: 'भाद्रपद शुक्ल चतुर्दशी पर सिक्किम का पारंपरिक इंद्रजात्रा महोत्सव एवं सांस्कृतिक उत्सव (राजकीय अवकाश)।',
          descriptionEn: 'Official Sikkim State Holiday celebrating the traditional Indrajatra harvest and thanksgiving festival.',
          isGovernmentHoliday: true,
        });
      }
    }

    // Aswina
    if (lunarMonthId === 'aswina') {
      if (stateEn === 'Manipur' && isShuklaPratipadaToday) {
        pushUnique({
          id: 'mera_chaorel_houba',
          nameOr: 'ମେରା ଚାଓରେଲ ହୌବା (ମଣିପୁର ସଦ୍ଭାବ ପର୍ବ)',
          nameHi: 'मेरा चाओरेल हौबा (मणिपुर सद्भाव पर्व)',
          nameEn: 'Mera Chaorel Houba',
          type: 'puja',
          descriptionOr: 'ମଣିପୁରର ମେରା ମାସ ପ୍ରଥମ ଦିବସରେ ପାହାଡ଼ ଓ ଉପତ୍ୟକା ସମୁଦାୟଙ୍କ ମଧ୍ୟରେ ଭାତୃଭାବ ଓ ଉପହାର ବିନିମୟ ପର୍ବ।',
          descriptionHi: 'मणिपुर में मेरा मास के प्रथम दिवस पर पर्वतीय एवं घाटी समुदायों के मध्य बंधुत्व व उपहार विनिमय पर्व।',
          descriptionEn: 'Traditional Manipuri festival celebrating fraternal harmony between hill and valley communities on Mera 1.',
          isGovernmentHoliday: false,
        });
      }
    }

    // Mera Houchongba: the 15th day of the Meitei month Mera = Aswina Purnima (published: 2024-10-17, 2025-10-07, 2026-10-26)
    if (lunarMonthId === 'aswina' && stateEn === 'Manipur' && isPurnimaToday()) {
      pushUnique({
        id: 'mera_houchongba',
        nameOr: 'ମେରା ହୌଚୋଙ୍ଗବା (ପାହାଡ଼-ଉପତ୍ୟକା ଏକତା ପର୍ବ)',
        nameHi: 'मेरा हौचोंगबा (पर्वत-घाटी एकता पर्व)',
        nameEn: 'Mera Houchongba',
        type: 'major',
        descriptionOr: 'ମେଇତେଇ ମାସ ମେରାର ୧୫ତମ ଦିନ; ମଣିପୁରର ପାହାଡ଼ ଓ ଉପତ୍ୟକାର ଲୋକେ ଇମ୍ଫାଲର କଙ୍ଗଲାରେ ଏକାଠି ହୁଅନ୍ତି।',
        descriptionHi: 'मैतेई महीने मेरा का 15वाँ दिन; मणिपुर के पर्वत और घाटी के लोग इंफाल के कंगला में मिलते हैं।',
        descriptionEn: 'The 15th day of the Meitei month Mera: people of the hills and the valley of Manipur meet at Kangla in Imphal.',
        isGovernmentHoliday: false,
      });
    }

    // Kartika
    if (lunarMonthId === 'kartika') {
      if (stateEn === 'West Bengal' && isShukla && isTithiToday(9)) {
        pushUnique({
          id: 'jagaddhatri_puja',
          nameOr: 'ଜଗଦ୍ଧାତ୍ରୀ ପୂଜା ମହାନବମୀ (ଚନ୍ଦନନଗର ଓ କୃଷ୍ଣନଗର)',
          nameHi: 'जगद्धात्री पूजा महानवमी (चंदननगर एवं कृष्णनगर)',
          nameEn: 'Jagaddhatri Puja (Maha Navami)',
          type: 'major',
          descriptionOr: 'କାର୍ତ୍ତିକ ଶୁକ୍ଳ ନବମୀରେ ଚନ୍ଦନନଗର, କୃଷ୍ଣନଗର ଓ ସମଗ୍ର ପଶ୍ଚିମବଙ୍ଗର ପ୍ରସିଦ୍ଧ ମା’ ଜଗଦ୍ଧାତ୍ରୀ ମହାପୂଜା।',
          descriptionHi: 'कार्तिक शुक्ल नवमी को चंदननगर, कृष्णनगर व बंगाल की विश्वप्रसिद्ध माँ जगद्धात्री महापूजा।',
          descriptionEn: 'Iconic West Bengal festival honoring Goddess Jagaddhatri celebrated with grandeur in Chandannagar & Krishnanagar.',
          isGovernmentHoliday: false,
        });
      }
    }

  }

  // 3. Dynamic Weekday & Official Fixed State Festivals / Holidays
  // Mizoram: Chapchar Kut (the first Friday of March; the state's 2026 list has 13 March) + Official State Days
  if (stateEn === 'Mizoram') {
    if (localMonth === 2 && (ctx.localYear === 2026 ? localDay === 13 : weekday === 5 && localDay <= 7)) {
      pushUnique({
        id: 'chapchar_kut',
        nameOr: 'ଚପଚାର କୁଟ (ମିଜୋରାମ ବସନ୍ତ ଓ ଚେରାଓ ନୃତ୍ୟ ମହୋତ୍ସବ)',
        nameHi: 'चपचार कुट (मिजोरम वसंत एवं बांस नृत्य महापर्व)',
        nameEn: 'Chapchar Kut (Mizoram Spring Festival)',
        type: 'major',
        descriptionOr: 'ମାର୍ଚ୍ଚର ଏକ ଶୁକ୍ରବାରରେ ମିଜୋରାମର ସର୍ବପ୍ରମୁଖ ବସନ୍ତ ଉତ୍ସବ ଚପଚାର କୁଟ ଓ ପାରମ୍ପରିକ ଚେରାଓ ବାଉଁଶ ନୃତ୍ୟ (ସରକାରୀ ଓ ବ୍ୟାଙ୍କ ଛୁଟି)।',
        descriptionHi: 'मार्च के एक शुक्रवार को मिजोरम का सर्वप्रमुख वसंत महापर्व चपचार कुट एवं पारंपरिक चेराव नृत्य (राजकीय एवं बैंक अवकाश)।',
        descriptionEn: 'Premier Mizoram spring festival observed on a Friday of March featuring Cheraw bamboo dance (State & Bank Holiday).',
        isGovernmentHoliday: true,
      });
    }
    addFixed(
      0,
      11,
      'missionary_day_mizoram',
      'ମିଶନାରୀ ଦିବସ (ମିଜୋରାମ)',
      'मिशनरी दिवस (मिजोरम)',
      'Missionary Day (Mizoram)',
      '୧୧ ଜାନୁଆରୀ ମିଜୋରାମର ସରକାରୀ ମିଶନାରୀ ଦିବସ ଛୁଟି।',
      '11 जनवरी मिजोरम का राजकीय मिशनरी दिवस अवकाश।',
      'Official Mizoram State Holiday observed annually on January 11.',
      true
    );
    addFixed(
      5,
      15,
      'yma_day',
      'ୱାଇ.ଏମ୍.ଏ. ଦିବସ (ମିଜୋରାମ)',
      'वाई.एम.ए. दिवस (मिजोरम)',
      'YMA Day (Mizoram)',
      '୧୫ ଜୁନ ଯୁବ ମିଜୋ ସଂଘ (YMA) ପ୍ରତିଷ୍ଠା ଦିବସ — ମିଜୋରାମ ସରକାରୀ ଛୁଟି।',
      '15 जून यंग मिजो एसोसिएशन स्थापना दिवस — मिजोरम राजकीय अवकाश।',
      'Official Mizoram State Holiday celebrating Young Mizo Association Day (June 15).',
      true
    );
    addFixed(
      5,
      30,
      'remna_ni',
      'ରେମନା ନି (ମିଜୋରାମ ଶାନ୍ତି ଚୁକ୍ତି ଦିବସ)',
      'रेमना नि (मिजोरम शांति दिवस)',
      'Remna Ni (Mizoram Peace Day)',
      '୩୦ ଜୁନ ୧୯୮୬ ଐତିହାସିକ ମିଜୋ ଶାନ୍ତି ଚୁକ୍ତି ଦିବସ — ମିଜୋରାମ ସରକାରୀ ଛୁଟି।',
      '30 जून 1986 ऐतिहासिक मिजो शांति समझौता दिवस — मिजोरम राजकीय अवकाश।',
      'Official Mizoram State Holiday commemorating the 1986 Mizo Peace Accord (June 30).',
      true
    );
    addFixed(
      11,
      15,
      'pawl_kut',
      'ପାୱଲ କୁଟ (ମିଜୋ ଶସ୍ୟ ସମାପ୍ତି ପର୍ବ)',
      'पावल कुट (मिजो फसल उत्सव)',
      'Pawl Kut (Mizoram Harvest Festival)',
      'ଫସଲ ଅମଳ ପରେ ଡିସେମ୍ବରରେ ପାଳିତ ମିଜୋରାମର ପାରମ୍ପରିକ ଧନ୍ୟବାଦ ଓ ଭୋଜି ପର୍ବ ପାୱଲ କୁଟ।',
      'फसल कटाई के उपरांत दिसंबर में मनाया जाने वाला मिजोरम का पारंपरिक धन्यवाद पर्व पावल कुट।',
      'Traditional post-harvest thanksgiving festival celebrated across Mizoram in December.',
      false
    );
  }

  // Assam Fixed State Days
  if (stateEn === 'Assam') {
    addFixed(
      0,
      31,
      'me_dam_me_phi',
      'ମେ-ଦାମ-ମେ-ଫି (ଆହୋମ ପୂର୍ବପୁରୁଷ ସ୍ମରଣ ପର୍ବ)',
      'मे-दाम-मे-फी (अहोम पूर्वज स्मरण पर्व)',
      'Me-Dam-Me-Phi',
      '୩୧ ଜାନୁଆରୀ ଆସାମର ତାଈ-ଆହୋମ ସମୁଦାୟଙ୍କ ପବିତ୍ର ପୂର୍ବପୁରୁଷ ବନ୍ଦନା ଉତ୍ସବ ମେ-ଦାମ-ମେ-ଫି (ସରକାରୀ ଛୁଟି)।',
      '31 जनवरी असम के ताई-अहोम समुदाय का पावन पूर्वज वंदना पर्व मे-दाम-मे-फी (राजकीय अवकाश)।',
      'Official Assam State Holiday observed by the Tai-Ahom community honoring ancestors on January 31.',
      true
    );
    addFixed(
      10,
      24,
      'lachit_divas',
      'ଲାଚିତ ଦିବସ (ମହାବୀର ଲାଚିତ ବରଫୁକନ ଦିବସ)',
      'लाचित दिवस (महावीर लाचित बोरफुकन दिवस)',
      'Lachit Divas (Lachit Borphukan Day)',
      'ସରାଇଘାଟ ଯୁଦ୍ଧର ଅମର ବୀର ଆହୋମ ସେନାପତି ଲାଚିତ ବରଫୁକନଙ୍କ ବୀରତ୍ୱ ସ୍ମରଣରେ ୨୪ ନଭେମ୍ବର ଲାଚିତ ଦିବସ।',
      'सरायघाट युद्ध के अमर नायक महावीर लाचित बोरफुकन के शौर्य स्मरण में 24 नवंबर लाचित दिवस।',
      'Assam observance honoring legendary Ahom general Lachit Borphukan for the Battle of Saraighat (Nov 24).',
      false
    );
  }

  // Tripura Fixed State Days
  if (stateEn === 'Tripura') {
    addFixed(
      0,
      19,
      'kokborok_day',
      'କୋକବରୋକ ଦିବସ (ତ୍ରିପୁରା ମାତୃଭାଷା ଦିବସ)',
      'कोकबोरोक दिवस (त्रिपुरा राजभाषा दिवस)',
      'Kokborok Day (Tripura)',
      '୧୯ ଜାନୁଆରୀ ୧୯୭୯ ତ୍ରିପୁରାର ସରକାରୀ ଭାଷା କୋକବରୋକ ମାନ୍ୟତା ଦିବସ।',
      '19 जनवरी 1979 त्रिपुरा की राजभाषा कोकबोरोक मान्यता एवं सांस्कृतिक गौरव दिवस।',
      'Annual Tripura observance celebrating official recognition of the Kokborok language (Jan 19, 1979).',
      false
    );
    addFixed(
      7,
      19,
      'bir_bikram_jayanti',
      'ମହାରାଜା ବୀର ବିକ୍ରମ କିଶୋର ମାଣିକ୍ୟ ଜୟନ୍ତୀ',
      'महाराजा बीर बिक्रम किशोर माणिक्य जयंती',
      'Maharaja Bir Bikram Kishore Manikya Jayanti',
      'ଆଧୁନିକ ତ୍ରିପୁରାର ନିର୍ମାତା ମହାରାଜା ବୀର ବିକ୍ରମ କିଶୋର ମାଣିକ୍ୟଙ୍କ ଜନ୍ମ ଜୟନ୍ତୀ (ତ୍ରିପୁରା ସରକାରୀ ଛୁଟି)।',
      'आधुनिक त्रिपुरा के निर्माता महाराजा बीर बिक्रम किशोर माणिक्य की जयंती (त्रिपुरा राजकीय अवकाश)।',
      'Official Tripura State Holiday honoring the architect of modern Tripura, Maharaja Bir Bikram (Aug 19).',
      true
    );
  }

  // Manipur Fixed State Days
  if (stateEn === 'Manipur') {
    addFixed(
      3,
      23,
      'khongjom_day',
      'ଖୋଙ୍ଗଜୋମ ଦିବସ (ମଣିପୁର ବୀର ଶହୀଦ ଦିବସ)',
      'खोंगजोम दिवस (मणिपुर वीर शहीद दिवस)',
      'Khongjom Day (Manipur)',
      '୧୮୯୧ ଆଙ୍ଗ୍ଲୋ-ମଣିପୁର ଯୁଦ୍ଧର ଅମର ବୀର ପାଓନା ବ୍ରଜବାସୀ ଓ ଶହୀଦମାନଙ୍କ ସ୍ମରଣରେ ଖୋଙ୍ଗଜୋମ ଦିବସ (ସରକାରୀ ଛୁଟି)।',
      '1891 आंग्ल-मणिपुर युद्ध के अमर वीरों के बलिदान स्मरण में खोंगजोम दिवस (मणिपुर राजकीय अवकाश)।',
      'Official Manipur State Holiday honoring the martyrs of the 1891 Battle of Khongjom (April 23).',
      true
    );
    addFixed(
      7,
      13,
      'patriots_day_manipur',
      'ଦେଶପ୍ରେମୀ ଦିବସ (ବୀର ଟିକେନ୍ଦ୍ରଜିତ ସ୍ମରଣ ଦିବସ)',
      'देशभक्त दिवस (वीर टिकेंद्रजीत स्मरण दिवस)',
      "Patriots' Day (Manipur)",
      '୧୩ ଅଗଷ୍ଟ ୧୮୯୧ ମଣିପୁରର ବୀର ଯୁବରାଜ ଟିକେନ୍ଦ୍ରଜିତ ଓ ଥାଙ୍ଗାଲ ଜେନେରାଲଙ୍କ ବଳିଦାନ ସ୍ମୃତି (ସରକାରୀ ଛୁଟି)।',
      '13 अगस्त 1891 वीर टिकेंद्रजीत एवं थंगल जनरल के सर्वोच्च बलिदान का स्मरण दिवस (मणिपुर राजकीय अवकाश)।',
      "Official Manipur State Holiday honoring Bir Tikendrajit and Thangal General (Patriots' Day, Aug 13).",
      true
    );
    addFixed(
      10,
      21,
      'sangai_festival',
      'ମଣିପୁର ସାଙ୍ଗାଇ ମହୋତ୍ସବ ଆରମ୍ଭ',
      'मणिपुर संगाई महोत्सव प्रारंभ',
      'Manipur Sangai Festival Begins',
      'ମଣିପୁରର ରାଜ୍ୟ ପଶୁ ସାଙ୍ଗାଇ ହରିଣ ନାମରେ ୨୧ ରୁ ୩୦ ନଭେମ୍ବର ପର୍ଯ୍ୟନ୍ତ ଭବ୍ୟ ସାଂସ୍କୃତିକ ଓ ପର୍ଯ୍ୟଟନ ମହୋତ୍ସବ।',
      'मणिपुर के राजकीय पशु संगाई हिरण को समर्पित 21 से 30 नवंबर तक भव्य सांस्कृतिक व पर्यटन महोत्सव।',
      'Flagship annual cultural and tourism festival of Manipur opening on November 21.',
      false
    );
    addFixed(
      11,
      12,
      'nupi_lan_day',
      'ନୁପି ଲାନ ଦିବସ (ମଣିପୁର ନାରୀ ସଂଗ୍ରାମ ଦିବସ)',
      'नुपी लान दिवस (मणिपुर नारी संघर्ष दिवस)',
      'Nupi Lan Day (Manipur)',
      '୧୨ ଡିସେମ୍ବର ୧୯୩୯ ମଣିପୁରୀ ମହିଳାମାନଙ୍କ ଐତିହାସିକ ସ୍ୱାଧୀନତା ଓ ନ୍ୟାୟ ସଂଗ୍ରାମ ସ୍ମରଣ (ସରକାରୀ ଛୁଟି)।',
      '12 दिसंबर 1939 मणिपुरी महिलाओं के ऐतिहासिक संघर्ष एवं साहस का स्मरण दिवस (मणिपुर राजकीय अवकाश)।',
      'Official Manipur State Holiday honoring the historic women uprising of 1939 (Dec 12).',
      true
    );
  }

  // Meghalaya Fixed State Days
  if (stateEn === 'Meghalaya') {
    addFixed(
      6,
      17,
      'u_tirot_sing_day',
      'ୟୁ ତିରୋତ ସିଙ୍ଗ ଦିବସ (ମେଘାଳୟ)',
      'यू तिरोत सिंग दिवस (मेघालय)',
      'U Tirot Sing Day (Meghalaya)',
      '୧୭ ଜୁଲାଇ ଖାସୀ ବୀର ସ୍ୱାଧୀନତା ସଂଗ୍ରାମୀ ୟୁ ତିରୋତ ସିଙ୍ଗଙ୍କ ପୁଣ୍ୟତିଥି — ମେଘାଳୟ ସରକାରୀ ଓ ବ୍ୟାଙ୍କ ଛୁଟି।',
      '17 जुलाई खासी वीर स्वतंत्रता सेनानी यू तिरोत सिंग की पुण्यतिथि — मेघालय राजकीय एवं बैंक अवकाश।',
      'Official Meghalaya State & Bank Holiday honoring Khasi freedom fighter U Tirot Sing (July 17).',
      true
    );
    // Wangala: the Friday between 7 and 13 November (state lists: 8 Nov 2024, 7 Nov 2025, 13 Nov 2026).
    addFixed(
      10,
      weekday === 5 && localDay >= 7 && localDay <= 13 ? localDay : 0,
      'wangala_festival',
      'ୱାଙ୍ଗାଲା ମହୋତ୍ସବ (ଶତ ଢୋଲ ଗାରୋ ଫସଲ ଉତ୍ସବ)',
      'वांगाला महोत्सव (सौ ढोल गारो फसल पर्व)',
      'Wangala Festival (100 Drums Festival)',
      'ମେଘାଳୟର ଗାରୋ ପାହାଡ଼ରେ ସୂର୍ଯ୍ୟଦେବ ସାଲଜୋଙ୍ଗଙ୍କ ସମ୍ମାନରେ ପାଳିତ ପ୍ରସିଦ୍ଧ ଶତ-ଢୋଲ ଫସଲ ଉତ୍ସବ ୱାଙ୍ଗାଲା।',
      'मेघालय की गारो पहाड़ियों में सूर्य देव सालजोंग के सम्मान में मनाया जाने वाला प्रसिद्ध सौ-ढोल फसल पर्व वांगाला।',
      'Iconic Garo post-harvest 100 Drums festival honoring Sun deity Saljong in Meghalaya.',
      true
    );
    addFixed(
      10,
      23,
      'seng_kut_snem',
      'ସେଙ୍ଗ କୁଟ ସ୍ନେମ (ଖାସି ସଂସ୍କୃତି ଦିବସ)',
      'सेंग कुट स्नेम (खासी परंपरा दिवस)',
      'Seng Kut Snem (Meghalaya)',
      '୨୩ ନଭେମ୍ବର ୧୮୯୯ ସେଙ୍ଗ ଖାସି ପ୍ରତିଷ୍ଠା ଓ ଖାସି ପରମ୍ପରା ସଂରକ୍ଷଣ ଦିବସ (ମେଘାଳୟ ସରକାରୀ ଛୁଟି)।',
      '23 नवंबर 1899 सेंग खासी स्थापना एवं खासी पारंपरिक संस्कृति संरक्षण दिवस (मेघालय राजकीय अवकाश)।',
      'Official Meghalaya State Holiday celebrating Seng Khasi heritage and indigenous culture (Nov 23).',
      true
    );
    addFixed(
      11,
      12,
      'pa_togan_sangma_day',
      'ପା ତୋଗାନ ନେଙ୍ଗମିଞ୍ଜା ସାଙ୍ଗମା ଦିବସ',
      'पा तोगान नेंगमिंजा संगमा दिवस',
      'Pa Togan Nengminza Sangma Day',
      '୧୨ ଡିସେମ୍ବର ଗାରୋ ବୀର ସ୍ୱାଧୀନତା ସଂଗ୍ରାମୀ ପା ତୋଗାନ ସାଙ୍ଗମାଙ୍କ ବଳିଦାନ ସ୍ମରଣ (ମେଘାଳୟ ସରକାରୀ ଛୁଟି)।',
      '12 दिसंबर गारो वीर स्वतंत्रता सेनानी पा तोगान संगमा के बलिदान का स्मरण दिवस (मेघालय राजकीय अवकाश)।',
      'Official Meghalaya State Holiday honoring Garo freedom fighter Pa Togan Nengminza Sangma (Dec 12).',
      true
    );
    addFixed(
      11,
      18,
      'u_soso_tham_day',
      'ୟୁ ସୋସୋ ଥାମ ପୁଣ୍ୟତିଥି (ଖାସି କବି ଦିବସ)',
      'यू सोसो थाम पुण्यतिथि (खासी महाकवि दिवस)',
      'Death Anniversary of U Soso Tham',
      '୧୮ ଡିସେମ୍ବର ପ୍ରଖ୍ୟାତ ଖାସି କବି ୟୁ ସୋସୋ ଥାମଙ୍କ ପୁଣ୍ୟତିଥି — ମେଘାଳୟ ସରକାରୀ ଛୁଟି।',
      '18 दिसंबर प्रख्यात खासी महाकवि यू सोसो थाम की पुण्यतिथि — मेघालय राजकीय अवकाश।',
      'Official Meghalaya State Holiday commemorating celebrated Khasi poet laureate U Soso Tham (Dec 18).',
      true
    );
    addFixed(
      11,
      30,
      'u_kiang_nangbah_day',
      'ୟୁ କିଆଙ୍ଗ ନାଙ୍ଗବାହ ଦିବସ (ଜୟନ୍ତିଆ ବୀର ଦିବସ)',
      'यू कियांग नांगबाह दिवस (जयंतिया वीर दिवस)',
      'U Kiang Nangbah Day (Meghalaya)',
      '୩୦ ଡିସେମ୍ବର ୧୮୬୨ ଜୟନ୍ତିଆ ବୀର ସ୍ୱାଧୀନତା ସଂଗ୍ରାମୀ ୟୁ କିଆଙ୍ଗ ନାଙ୍ଗବାହଙ୍କ ଶହୀଦ ଦିବସ (ସରକାରୀ ଛୁଟି)।',
      '30 दिसंबर 1862 जयंतिया वीर स्वतंत्रता सेनानी यू कियांग नांगबाह का बलिदान दिवस (मेघालय राजकीय अवकाश)।',
      'Official Meghalaya State Holiday honoring Jaintia freedom fighter U Kiang Nangbah (Dec 30).',
      true
    );
  }

  // Nagaland Traditional Tribal Harvest Festivals
  if (stateEn === 'Nagaland') {
    addFixed(
      1,
      25,
      'sekrenyi',
      'ସେକ୍ରେନୀ ମହୋତ୍ସବ (ଅଙ୍ଗାମୀ ନାଗା ଶୁଦ୍ଧି ପର୍ବ)',
      'सेक्रेनी महोत्सव (अंगामी नागा शुद्धि पर्व)',
      'Sekrenyi Festival (Angami Naga)',
      '୨୫ ଫେବୃଆରୀରୁ ନାଗାଲାଣ୍ଡର ଅଙ୍ଗାମୀ ନାଗା ସମୁଦାୟଙ୍କ ୧୦-ଦିନିଆ ପବିତ୍ର ଶୁଦ୍ଧି ଓ ନବୀକରଣ ଉତ୍ସବ ସେକ୍ରେନୀ।',
      '25 फरवरी से नागालैंड के अंगामी नागा समुदाय का दस दिवसीय पावन शुद्धि एवं नवचेतना पर्व सेक्रेनी।',
      'Major Angami Naga purification and sanctification festival celebrated in Nagaland starting Feb 25.',
      false
    );
    addFixed(
      4,
      1,
      'moatsu',
      'ମୋଆତ୍ସୁ ମହୋତ୍ସବ (ଆଓ ନାଗା ବୁଣା ପର୍ବ)',
      'मोआत्सु महोत्सव (आओ नागा बुवाई पर्व)',
      'Moatsu Festival (Ao Naga)',
      'ମଇ ପ୍ରଥମ ସପ୍ତାହରେ ନାଗାଲାଣ୍ଡର ଆଓ ନାଗା ସମୁଦାୟଙ୍କ ବୀଜ ବପନ ପରେ ପାଳିତ ଆନନ୍ଦ ଉତ୍ସବ ମୋଆତ୍ସୁ।',
      'मई माह में नागालैंड के आओ नागा समुदाय द्वारा फसल बुवाई उपरांत मनाया जाने वाला मोआत्सु महोत्सव।',
      'Vibrant Ao Naga post-sowing celebration of community fellowship and harvest blessings in Nagaland.',
      false
    );
    addFixed(
      6,
      8,
      'tuluni',
      'ତୁଲୁନୀ ମହୋତ୍ସବ (ସୁମୀ ନାଗା ଫସଲ ଉତ୍ସବ)',
      'तुलुनी महोत्सव (सुमी नागा फसल उत्सव)',
      'Tuluni Festival (Sumi Naga)',
      '୮ ଜୁଲାଇ ନାଗାଲାଣ୍ଡର ସୁମୀ ନାଗା ସମୁଦାୟଙ୍କ ପ୍ରମୁଖ କୃଷି ଓ ବନ୍ଧୁତ୍ୱ ଉତ୍ସବ ତୁଲୁନୀ।',
      '8 जुलाई नागालैंड के सुमी नागा समुदाय का प्रमुख कृषि एवं सामुदायिक सौहार्द महोत्सव तुलुनी।',
      'Major Sumi Naga mid-year agrarian feast and fellowship festival celebrated on July 8 in Nagaland.',
      false
    );
    addFixed(
      7,
      1,
      'tsungremmong',
      'ସୁଙ୍ଗ୍ରେମମୋଙ୍ଗ ମହୋତ୍ସବ (ଆଓ ନାଗା ଅମଳ ଉତ୍ସବ)',
      'सुंग्रेममोंग महोत्सव (आओ नागा फसल कटाई पर्व)',
      'Tsungremmong Festival (Ao Naga)',
      'ଅଗଷ୍ଟ ପ୍ରଥମ ସପ୍ତାହରେ ନାଗାଲାଣ୍ଡର ଆଓ ନାଗା ସମୁଦାୟଙ୍କ ଶସ୍ୟ ଅମଳ ଓ କୃତଜ୍ଞତା ମହୋତ୍ସବ ସୁଙ୍ଗ୍ରେମମୋଙ୍ଗ।',
      'अगस्त प्रथम सप्ताह में नागालैंड के आओ नागा समुदाय का फसल कटाई व धन्यवाद पर्व सुंग्रेममोंग।',
      'Premier Ao Naga pre-harvest thanksgiving festival celebrated across Mokokchung and Nagaland from Aug 1.',
      false
    );
    addFixed(
      10,
      7,
      'tokhu_emong',
      'ତୋଖୁ ଏମୋଙ୍ଗ (ଲୋଥା ନାଗା ଶସ୍ୟ ସମାପ୍ତି ପର୍ବ)',
      'तोखु एमोंग (लोथा नागा फसल महोत्सव)',
      'Tokhu Emong (Lotha Naga)',
      '୭ ନଭେମ୍ବର ନାଗାଲାଣ୍ଡର ଲୋଥା ନାଗା ସମୁଦାୟଙ୍କ ୯-ଦିନିଆ ଫସଲ ଅମଳ ଓ କ୍ଷମା-ମୈତ୍ରୀ ମହୋତ୍ସବ ତୋଖୁ ଏମୋଙ୍ଗ।',
      '7 नवंबर नागालैंड के लोथा नागा समुदाय का नौ दिवसीय फसल समाप्ति व मैत्री महापर्व तोखु एमोंग।',
      'Grand Lotha Naga post-harvest festival of gratitude and reconciliation beginning November 7 in Nagaland.',
      false
    );
  }

  // Sikkim Fixed State Days
  if (stateEn === 'Sikkim') {
    addFixed(
      7,
      8,
      'tendong_lho_rum_faat',
      'ତେନ୍ଦୋଙ୍ଗ ଳୋ ରୁମ ଫାତ (ଲେପ୍ଚା ପର୍ବତ ପୂଜା)',
      'तेंदोंग ल्हो रुम फात (लेप्चा पर्वत वंदना पर्व)',
      'Tendong Lho Rum Faat',
      '୮ ଅଗଷ୍ଟ ସିକ୍କିମର ଲେପ୍ଚା ସମୁଦାୟଙ୍କ ପ୍ରାଚୀନ ତେନ୍ଦୋଙ୍ଗ ପର୍ବତ ବନ୍ଦନା ଓ ପ୍ରକୃତି ପୂଜା ପର୍ବ (ସରକାରୀ ଛୁଟି)।',
      '8 अगस्त सिक्किम के लेप्चा समुदाय का प्राचीन तेंदोंग पर्वत एवं प्रकृति वंदना पर्व (राजकीय अवकाश)।',
      'Official Sikkim State Holiday observed by the Lepcha community honoring sacred Mount Tendong (Aug 8).',
      true
    );
    addFixed(
      11,
      30,
      'tamu_lochar',
      'ତାମୁ ଲୋଚାର (ଗୁରୁଙ୍ଗ ନବବର୍ଷ)',
      'तामू लोचार (गुरुंग नववर्ष)',
      'Tamu Lochar (Gurung New Year)',
      '୩୦ ଡିସେମ୍ବର ସିକ୍କିମର ଗୁରୁଙ୍ଗ ସମୁଦାୟଙ୍କ ପାରମ୍ପରିକ ନବବର୍ଷ ମହୋତ୍ସବ ତାମୁ ଲୋଚାର (ସରକାରୀ ଛୁଟି)।',
      '30 दिसंबर सिक्किम के गुरुंग समुदाय का पारंपरिक नववर्ष महोत्सव तामू लोचार (राजकीय अवकाश)।',
      'Official Sikkim State Holiday celebrating the traditional Gurung New Year Tamu Lochar (Dec 30).',
      true
    );
  }

  // Arunachal Pradesh Fixed Official Tribal State Holidays
  if (stateEn === 'Arunachal Pradesh') {
    addFixed(
      1,
      26,
      'nyokum_yullo',
      'ନ୍ୟୋକୁମ ୟୁଲ୍ଲୋ (ନ୍ୟିଶି ଫସଲ ଓ ସମୃଦ୍ଧି ପର୍ବ)',
      'न्योकोम युल्लो (न्यिशी कृषि महापर्व)',
      'Nyokum Yullo (Arunachal Pradesh)',
      '୨୬ ଫେବୃଆରୀ ଅରୁଣାଚଳ ପ୍ରଦେଶର ନ୍ୟିଶି ସମୁଦାୟଙ୍କ ପ୍ରମୁଖ କୃଷି ଓ ଶାନ୍ତି ମହୋତ୍ସବ ନ୍ୟୋକୁମ ୟୁଲ୍ଲୋ (ସରକାରୀ ଛୁଟି)।',
      '26 फरवरी अरुणाचल प्रदेश के न्यिशी समुदाय का प्रमुख कृषि एवं समृद्धि महापर्व न्योकोम युल्लो (राजकीय अवकाश)।',
      'Official Arunachal Pradesh State Holiday celebrating the premier Nyishi agricultural festival Nyokum Yullo (Feb 26).',
      true
    );
    addFixed(
      3,
      5,
      'mopin',
      'ମୋପିନ ମହୋତ୍ସବ (ଗାଲୋ କୃଷି ଓ ସମୃଦ୍ଧି ପର୍ବ)',
      'मोपिन महोत्सव (गालो कृषि महापर्व)',
      'Mopin Festival (Arunachal Pradesh)',
      '୫ ଏପ୍ରିଲ ଅରୁଣାଚଳ ପ୍ରଦେଶର ଗାଲୋ ସମୁଦାୟଙ୍କ ପୋପିର ନୃତ୍ୟ ଓ ସମୃଦ୍ଧି ଉତ୍ସବ ମୋପିନ (ସରକାରୀ ଛୁଟି)।',
      '5 अप्रैल अरुणाचल प्रदेश के गालो समुदाय का पावन कृषि एवं पोपिर नृत्य महापर्व मोपिन (राजकीय अवकाश)।',
      'Official Arunachal Pradesh State Holiday celebrating the Galo harvest festival Mopin (April 5).',
      true
    );
    addFixed(
      6,
      5,
      'dree_festival',
      'ଦ୍ରୀ ମହୋତ୍ସବ (ଆପାତାନୀ କୃଷି ଉତ୍ସବ)',
      'द्री महोत्सव (आपातानी कृषि महापर्व)',
      'Dree Festival (Arunachal Pradesh)',
      '୫ ଜୁଲାଇ ଜିରୋ ଉପତ୍ୟକାର ଆପାତାନୀ ସମୁଦାୟଙ୍କ ପ୍ରମୁଖ ଶସ୍ୟ ସୁରକ୍ଷା ମହୋତ୍ସବ ଦ୍ରୀ (ସରକାରୀ ଛୁଟି)।',
      '5 जुलाई जीरो घाटी के आपातानी समुदाय का प्रमुख फसल रक्षा एवं समृद्धि महापर्व द्री (राजकीय अवकाश)।',
      'Official Arunachal Pradesh State Holiday celebrating the Apatani agricultural festival Dree in Ziro Valley (July 5).',
      true
    );
    addFixed(
      8,
      1,
      'solung',
      'ସୋଲୁଙ୍ଗ ମହୋତ୍ସବ (ଆଦି ସମୁଦାୟ ଫସଲ ଉତ୍ସବ)',
      'सोलुंग महोत्सव (आदि समुदाय कृषि महापर्व)',
      'Solung Festival (Arunachal Pradesh)',
      '୧ ସେପ୍ଟେମ୍ବର ଅରୁଣାଚଳ ପ୍ରଦେଶର ଆଦି ସମୁଦାୟଙ୍କ ପ୍ରମୁଖ କୃଷି ଓ ପୋନୁଙ୍ଗ ନୃତ୍ୟ ପର୍ବ ସୋଲୁଙ୍ଗ (ସରକାରୀ ଛୁଟି)।',
      '1 सितंबर अरुणाचल प्रदेश के आदि समुदाय का प्रमुख कृषि एवं पोनुंग नृत्य महापर्व सोलुंग (राजकीय अवकाश)।',
      'Official Arunachal Pradesh State Holiday celebrating the Adi community harvest festival Solung (Sept 1).',
      true
    );
    addFixed(
      11,
      1,
      'indigenous_faith_day',
      'ସ୍ୱଦେଶୀ ଆସ୍ଥା ଦିବସ (ଅରୁଣାଚଳ ପ୍ରଦେଶ)',
      'स्वदेशी आस्था दिवस (अरुणाचल प्रदेश)',
      'Indigenous Faith Day (Arunachal Pradesh)',
      '୧ ଡିସେମ୍ବର ଅରୁଣାଚଳ ପ୍ରଦେଶର ପାରମ୍ପରିକ ଦୋନ୍ୟି-ପୋଲୋ ଓ ସ୍ୱଦେଶୀ ଆସ୍ଥା ସଂରକ୍ଷଣ ଦିବସ (ସରକାରୀ ଛୁଟି)।',
      '1 दिसंबर अरुणाचल प्रदेश का पारंपरिक दोन्यी-पोलो एवं स्वदेशी आस्था संरक्षण दिवस (राजकीय अवकाश)।',
      'Official Arunachal Pradesh State Holiday honoring Donyi-Polo and indigenous spiritual traditions (Dec 1).',
      true
    );
  }

  // Andaman and Nicobar Islands Fixed UT Days
  if (stateEn === 'Andaman and Nicobar Islands') {
    addFixed(
      0,
      5,
      'island_tourism_festival',
      'ଦ୍ୱୀପ ପର୍ଯ୍ୟଟନ ମହୋତ୍ସବ (ପୋର୍ଟ ବ୍ଲେୟାର)',
      'द्वीप पर्यटन महोत्सव (पोर्ट ब्लेयर)',
      'Island Tourism Festival (Andaman & Nicobar)',
      'ଜାନୁଆରୀ ମାସରେ ପୋର୍ଟ ବ୍ଲେୟାରରେ ଅନୁଷ୍ଠିତ ଆଣ୍ଡାମାନ ଓ ନିକୋବର ଦ୍ୱୀପପୁଞ୍ଜର ଭବ୍ୟ ବାର୍ଷିକ ପର୍ଯ୍ୟଟନ ଓ ସାଂସ୍କୃତିକ ମହୋତ୍ସବ।',
      'जनवरी माह में पोर्ट ब्लेयर में आयोजित अंडमान और निकोबार द्वीप समूह का भव्य वार्षिक पर्यटन एवं सांस्कृतिक महोत्सव।',
      'Annual flagship cultural and eco-tourism festival hosted across Port Blair and the Andaman & Nicobar Islands.',
      false
    );
    addFixed(
      10,
      1,
      'andaman_nicobar_day',
      'ଆଣ୍ଡାମାନ ଓ ନିକୋବର କେନ୍ଦ୍ରଶାସିତ ଅଞ୍ଚଳ ପ୍ରତିଷ୍ଠା ଦିବସ',
      'अंडमान एवं निकोबार केंद्रशासित प्रदेश स्थापना दिवस',
      'Andaman & Nicobar UT Formation Day',
      '୧ ନଭେମ୍ବର ୧୯୫୬ ଆଣ୍ଡାମାନ ଓ ନିକୋବର ଦ୍ୱୀପପୁଞ୍ଜ କେନ୍ଦ୍ରଶାସିତ ଅଞ୍ଚଳ ଗଠନ ଦିବସ।',
      '1 नवंबर 1956 अंडमान और निकोबार द्वीप समूह केंद्रशासित प्रदेश स्थापना दिवस।',
      'Commemorates the formation of Andaman and Nicobar Islands as a Union Territory on November 1, 1956.',
      false
    );
    addFixed(
      11,
      30,
      'netaji_tricolour_day',
      'ନେତାଜୀ ତ୍ରିରଙ୍ଗା ଉତ୍ତୋଳନ ସ୍ମୃତି ଦିବସ (ପୋର୍ଟ ବ୍ଲେୟାର)',
      'नेताजी तिरंगा ध्वजारोहण स्मृति दिवस (पोर्ट ब्लेयर)',
      'Netaji Flag Hoisting Day (Port Blair, 1943)',
      '୩୦ ଡିସେମ୍ବର ୧୯୪୩ ପୋର୍ଟ ବ୍ଲେୟାରରେ ନେତାଜୀ ସୁଭାଷ ଚନ୍ଦ୍ର ବୋଷଙ୍କ ପ୍ରଥମ ସ୍ୱାଧୀନ ଭାରତୀୟ ତ୍ରିରଙ୍ଗା ଉତ୍ତୋଳନ ସ୍ମୃତି ଦିବସ।',
      '30 दिसंबर 1943 को पोर्ट ब्लेयर में नेताजी सुभाष चंद्र बोस द्वारा प्रथम भारतीय तिरंगा ध्वजारोहण का ऐतिहासिक स्मृति दिवस।',
      'Historic anniversary of Netaji Subhas Chandra Bose hoisting the Indian Tricolour at Port Blair on Dec 30, 1943.',
      false
    );
  }
}
