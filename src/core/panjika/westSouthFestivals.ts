import type { StateFestivalContext } from './indianStateFestivals';
import type { StateFestivalHelpers } from './northCentralFestivals';
import type { DynamicOdiaDayInfo } from './odia_calendar_engine';

export const WEST_SOUTH_STATES: readonly string[] = [
  'Maharashtra',
  'Gujarat',
  'Goa',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Karnataka',
  'Andhra Pradesh',
  'Telangana',
  'Tamil Nadu',
  'Puducherry',
  'Kerala',
  'Lakshadweep',
] as const;

function inStates(stateEn: string, allowed: readonly string[]): boolean {
  return allowed.includes(stateEn);
}

/**
 * Adds authentic regional festivals, vratas, state foundation days, and gazetted/public
 * holidays for all 11 West & South India States/UTs without any cross-state leakage.
 */
export function addWestSouthStateFestivals(
  ctx: StateFestivalContext,
  helpers: StateFestivalHelpers,
  festivals: DynamicOdiaDayInfo['festivals']
): void {
  const {
    stateEn,
    solarRashiIdx,
    odiaSolarDay,
    isTomorrowMakaraSankranti,
    lunarMonthId,
    isAdhikaMasa,
    tithiNumber,
    isShukla,
    weekday,
  } = ctx;

  if (!inStates(stateEn, WEST_SOUTH_STATES)) {
    return;
  }

  const pushUnique = (item: DynamicOdiaDayInfo['festivals'][number]): void => {
    if (!festivals.some((f) => f.id === item.id)) {
      festivals.push(item);
    }
  };

  const { isTithiToday, isPurnimaToday, isAmavasyaToday, addFixed } = helpers;

  // 1. Solar & Nakshatra Regional Festivals (Astronomical, 1900-2150+)
  if (isTomorrowMakaraSankranti) {
    if (inStates(stateEn, ['Tamil Nadu', 'Puducherry'])) {
      pushUnique({
        id: 'bhogi_pongal',
        nameOr: 'ଭୋଗୀ ପୋଙ୍ଗଲ (ମାର୍ଗଳୀ ସମାପ୍ତି)',
        nameHi: 'भोगी पोंगल (मार्कज़ी समापन)',
        nameEn: 'Bhogi Pongal',
        type: 'major',
        descriptionOr: 'ଥାଇ ପୋଙ୍ଗଲ ପୂର୍ବ ଦିନ ତାମିଲନାଡ଼ୁ ଓ ପୁଦୁଚେରୀରେ ପାରମ୍ପରିକ ଭୋଗୀ ମନ୍ତଗୀ ଅଗ୍ନି ଓ ନବୀକରଣ ଉତ୍ସବ।',
        descriptionHi: 'थाई पोंगल की पूर्व संध्या पर तमिलनाडु व पुदुचेरी का पावन भोगी पोंगल व इंद्र देव पूजन।',
        descriptionEn: 'First day of Tamil Pongal festivities observed on the eve of Thai Pongal with dawn Bhogi bonfires.',
        isGovernmentHoliday: false,
      });
    } else if (stateEn === 'Maharashtra') {
      pushUnique({
        id: 'bhogi_maharashtra',
        nameOr: 'ଭୋଗୀ (ମକର ସଂକ୍ରାନ୍ତି ପୂର୍ବ ପର୍ବ)',
        nameHi: 'भोगी (मकर संक्रांति पूर्व पर्व)',
        nameEn: 'Bhogi (Makara Sankranti Eve)',
        type: 'puja',
        descriptionOr: 'ମକର ସଂକ୍ରାନ୍ତି ପୂର୍ବ ଦିନ ମହାରାଷ୍ଟ୍ରରେ ଶୀତକାଳୀନ ଭୋଗୀ ମିଶ୍ରିତ ପରିବା ଭାଜି ଓ ତିଳ-ଭାକରୀ ପର୍ବ।',
        descriptionHi: 'मकर संक्रांति से एक दिन पूर्व महाराष्ट्र का पारंपरिक भोगी पर्व एवं तिल-भाकरी नैवेद्य।',
        descriptionEn: 'Traditional Maharashtrian observance on the eve of Makara Sankranti celebrating winter harvest bounty.',
        isGovernmentHoliday: false,
      });
    }
  }

  // Day after Uttarayan / Makara Sankranti (and the day after that for Mukkanuma).
  if (ctx.sankrantiYesterdayRashiIdx === 9 && inStates(stateEn, ['Gujarat', 'Dadra and Nagar Haveli and Daman and Diu'])) {
    pushUnique({
      id: 'vasi_uttarayan',
      nameOr: 'ବାସୀ ଉତ୍ତରାୟଣ (ପତଙ୍ଗ ଉତ୍ସବ ଦ୍ୱିତୀୟ ଦିବସ)',
      nameHi: 'वासी उत्तरायण (पतंग महोत्सव द्वितीय दिवस)',
      nameEn: 'Vasi Uttarayan (Kite Festival Day 2)',
      type: 'major',
      descriptionOr: 'ଉତ୍ତରାୟଣ ପରଦିନ ଗୁଜରାଟ ଓ ଦାଦରା-ନଗର ହାବେଳୀ ତଥା ଦମନ-ଦିଉରେ ପାରମ୍ପରିକ ବାସୀ ଉତ୍ତରାୟଣ ପର୍ବ।',
      descriptionHi: 'उत्तरायण के अगले दिन गुजरात व दमण-दीव में पारंपरिक वासी उत्तरायण व पतंग उत्सव।',
      descriptionEn: 'Second day of Gujarat Uttarayan festivities marked by kite flying and traditional leftover delicacies.',
      isGovernmentHoliday: false,
    });
  }

  if (ctx.sankrantiTwoDaysAgoRashiIdx === 9 && inStates(stateEn, ['Andhra Pradesh', 'Telangana'])) {
    pushUnique({
      id: 'mukkanuma',
      nameOr: 'ମୁକ୍କନୁମା (ତେଲୁଗୁ ସଂକ୍ରାନ୍ତି ଚତୁର୍ଥ ଦିବସ)',
      nameHi: 'मुक्कनुमा (संक्रांति चतुर्थ दिवस)',
      nameEn: 'Mukkanuma (Sankranti Day 4)',
      type: 'puja',
      descriptionOr: 'ଭୋଗୀ, ସଂକ୍ରାନ୍ତି ଓ କନୁମା ପରେ ଆନ୍ଧ୍ର ଓ ତେଲେଙ୍ଗାନାରେ ପାରମ୍ପରିକ ମୁକ୍କନୁମା ପୂଜନ ଓ କୃଷି ଉତ୍ସବ।',
      descriptionHi: 'भोगी, संक्रांति व कनुमा के पश्चात आंध्र प्रदेश व तेलंगाना का पारंपरिक मुक्कनुमा पर्व।',
      descriptionEn: 'Concluding day of the four-day Telugu Sankranti harvest festival.',
      isGovernmentHoliday: false,
    });
  }

  // Tamil Nadu & Puducherry Solar-Nakshatra Calendar Festivals
  if (inStates(stateEn, ['Tamil Nadu', 'Puducherry'])) {
    if (ctx.isStarDayToday?.('masi_magam')) {
      pushUnique({
        id: 'masi_magam',
        nameOr: 'ମାସି ମାଗମ୍ (ତୀର୍ଥ ସ୍ନାନ ମହୋତ୍ସବ)',
        nameHi: 'मासी मागम (पवित्र तीर्थ स्नान महापर्व)',
        nameEn: 'Masi Magam',
        type: 'major',
        descriptionOr: 'ତାମିଲ ମାସି ମାସ ମଘା ନକ୍ଷତ୍ରରେ କୁମ୍ବକୋଣମ୍ ଓ ସମୁଦ୍ର ତୀର୍ଥରେ ଦେବତାମାନଙ୍କ ପବିତ୍ର ସ୍ନାନ ଉତ୍ସବ।',
        descriptionHi: 'तमिल मासी मास के मघा नक्षत्र पर कुंभकोणम, रामेश्वरम व समुद्र तीर्थों में पवित्र देव स्नान पर्व।',
        descriptionEn: 'Sacred Tamil festival of holy river & ocean immersion celebrated in Maasi month under Magha Nakshatra.',
        isGovernmentHoliday: false,
      });
    }

    if (ctx.isStarDayToday?.('panguni_uthiram')) {
      pushUnique({
        id: 'panguni_uthiram',
        nameOr: 'ପଙ୍ଗୁନି ଉଥିରମ୍ (ଶିବ-ଶକ୍ତି ଓ ମୁରୁଗନ୍ କଲ୍ୟାଣୋତ୍ସବ)',
        nameHi: 'पंगुनि उथिरम (शिव-पार्वती व मुरुगन कल्याणोत्सव)',
        nameEn: 'Panguni Uthiram',
        type: 'major',
        descriptionOr: 'ପଙ୍ଗୁନି ମାସ ଉତ୍ତରା ଫାଲ୍‌ଗୁନୀ ନକ୍ଷତ୍ରରେ ପାଳନୀ ଓ ଦକ୍ଷିଣ ଭାରତ ମନ୍ଦିରମାନଙ୍କ ଦିବ୍ୟ କଲ୍ୟାଣ ଉତ୍ସବ।',
        descriptionHi: 'तमिल पंगुनि मास उत्तरा फाल्गुनी नक्षत्र में भगवान मुरुगन व शिव-पार्वती दिव्य विवाह महोत्सव।',
        descriptionEn: 'Major Tamil temple festival honoring celestial weddings of Lord Murugan, Lord Shiva & Lord Ranganatha.',
        isGovernmentHoliday: false,
      });
    }

    if (solarRashiIdx === 0 && isPurnimaToday()) {
      pushUnique({
        id: 'chitra_pournami',
        nameOr: 'ଚିତ୍ରା ପୌର୍ଣ୍ଣମୀ (ଚିତ୍ତିରାଇ ଉତ୍ସବ)',
        nameHi: 'चित्रा पूर्णिमा (चित्तिरई महापर्व)',
        nameEn: 'Chitra Pournami (Chithirai Festival)',
        type: 'major',
        descriptionOr: 'ତାମିଲ ଚିତ୍ତିରାଇ ମାସ ପୂର୍ଣ୍ଣିମାରେ ମଦୁରାଇ ମୀନାକ୍ଷୀ-ସୁନ୍ଦରେଶ୍ୱର ଓ ଚିତ୍ରଗୁପ୍ତ ମହାପୂଜା।',
        descriptionHi: 'तमिल चित्तिरई मास पूर्णिमा पर मदुरै मीनाक्षी मंदिर महापर्व एवं श्री चित्रगुप्त आराधना।',
        descriptionEn: 'Sacred full moon of the Tamil Chithirai month dedicated to Chithragupta & Madurai Chithirai festivities.',
        isGovernmentHoliday: false,
      });
    }

    if (ctx.isStarDayToday?.('vaikasi_visakam')) {
      pushUnique({
        id: 'vaikasi_visakam',
        nameOr: 'ବୈକାଶି ବିଶାଖମ୍ (ଭଗବାନ ମୁରୁଗନ୍ ଆବିର୍ଭାବ)',
        nameHi: 'वैकासि विसाखम (भगवान मुरुगन प्राकट्योत्सव)',
        nameEn: 'Vaikasi Visakam',
        type: 'major',
        descriptionOr: 'ବୈକାଶି ମାସ ବିଶାଖା ନକ୍ଷତ୍ରରେ ଭଗବାନ କାର୍ତ୍ତିକେୟ ଶ୍ରୀ ମୁରୁଗନ୍ଙ୍କ ପବିତ୍ର ଆବିର୍ଭାବ ମହୋତ୍ସବ।',
        descriptionHi: 'तमिल वैकासि मास के विशाखा नक्षत्र में भगवान कार्तिकेय (मुरुगन) का पावन जन्म महोत्सव।',
        descriptionEn: 'Appearance day of Lord Murugan (Subramanya) celebrated in Vaikasi month under Visakha Nakshatra.',
        isGovernmentHoliday: false,
      });
    }

    if (solarRashiIdx === 3 && odiaSolarDay === 18) {
      pushUnique({
        id: 'aadi_perukku',
        nameOr: 'ଆଡ଼ି ପେରୁକ୍କୁ (ପଥିନେଟ୍ଟାମ୍ ପେରୁକ୍କୁ ନଦୀ ଉତ୍ସବ)',
        nameHi: 'आडि पेरुक्कु (कावेरी नदी धन्यवाद उत्सव)',
        nameEn: 'Aadi Perukku (Pathinettam Perukku)',
        type: 'major',
        descriptionOr: 'ଆଡ଼ି ମାସ ୧୮ତମ ଦିନରେ କାବେରୀ ଓ ଜୀବନଦାୟିନୀ ନଦୀମାନଙ୍କ ପ୍ରତି କୃତଜ୍ଞତା ଓ ମୌସୁମୀ ଉତ୍ସବ।',
        descriptionHi: 'तमिल आडि मास के अठारहवें दिन कावेरी व जीवनदायिनी नदियों की कृतज्ञता व पूजा का महापर्व।',
        descriptionEn: 'Traditional Tamil monsoon water-gratitude festival celebrated on the 18th day of Aadi month.',
        isGovernmentHoliday: false,
      });
    }

    if (ctx.isStarDayToday?.('aadi_krithigai')) {
      pushUnique({
        id: 'aadi_krithigai',
        nameOr: 'ଆଡ଼ି କୃତିଗାଇ (ଶ୍ରୀ ମୁରୁଗନ୍ ଆରାଧନା)',
        nameHi: 'आडि कृतिगई (भगवान मुरुगन महापूजा)',
        nameEn: 'Aadi Krithigai',
        type: 'puja',
        descriptionOr: 'ଆଡ଼ି ମାସ କୃତ୍ତିକା ନକ୍ଷତ୍ରରେ ଶ୍ରୀ ମୁରୁଗନ୍ଙ୍କ ଛଅ ଆରୁପଡ଼ାଇ ମନ୍ଦିରରେ ବିଶେଷ କାବଡ଼ି ପୂଜା।',
        descriptionHi: 'तमिल आडि मास कृत्तिका नक्षत्र पर भगवान मुरुगन मंदिरों में पावन कावड़ी एवं विशेष पूजन।',
        descriptionEn: 'Auspicious Aadi month Krittika star observance honoring Lord Murugan with Kavadi offerings.',
        isGovernmentHoliday: false,
      });
    }

    if (solarRashiIdx === 3 && isAmavasyaToday() && !ctx.isAnotherAmavasyaInSolarMonth?.(1)) {
      pushUnique({
        id: 'aadi_amavasai',
        nameOr: 'ଆଡ଼ି ଅମାବାସ୍ୟା (ପିତୃ ତର୍ପଣ ଓ ରାମେଶ୍ୱରମ୍ ସ୍ନାନ)',
        nameHi: 'आडि अमावस्या (पितृ तर्पण एवं तीर्थ स्नान)',
        nameEn: 'Aadi Amavasai',
        type: 'puja',
        descriptionOr: 'ତାମିଲ ଆଡ଼ି ଅମାବାସ୍ୟାରେ ରାମେଶ୍ୱରମ୍ ଓ ପବିତ୍ର ତୀର୍ଥରେ ପୂର୍ବପୁରୁଷଙ୍କ ତର୍ପଣ ଦିବସ।',
        descriptionHi: 'तमिल आडि मास अमावस्या पर रामेश्वरम व समुद्र तटों पर पावन पितृ तर्पण दिवस।',
        descriptionEn: 'Premier Tamil ancestral Tarpanam observance in Aadi month at Rameswaram & sacred rivers.',
        isGovernmentHoliday: false,
      });
    }

    if (ctx.isStarDayToday?.('arudra_darshan')) {
      pushUnique({
        id: 'arudra_darshan',
        nameOr: 'ଆରୁଦ୍ରା ଦର୍ଶନମ୍ (ଥିରୁବାଧିରାଇ ନଟରାଜ ଉତ୍ସବ)',
        nameHi: 'आरुद्रा दर्शनम (चिदंबरम नटराज महोत्सव)',
        nameEn: 'Arudra Darshan (Thiruvadhirai)',
        type: 'major',
        descriptionOr: 'ମାର୍ଗଳୀ ମାସ ଆର୍ଦ୍ରା ନକ୍ଷତ୍ରରେ ଚିଦାମ୍ବରମ୍ ଶ୍ରୀ ନଟରାଜଙ୍କ ମହାଭିଷେକ ଓ ଆରୁଦ୍ରା ଦର୍ଶନ।',
        descriptionHi: 'मार्कज़ी मास आर्द्रा नक्षत्र पर चिदंबरम भगवान नटराज का पावन आरुद्रा दर्शन महोत्सव।',
        descriptionEn: 'Sacred Chidambaram cosmic dance festival of Lord Nataraja under Ardra star in Margazhi.',
        isGovernmentHoliday: false,
      });
    }
  }

  // Kerala Solar-Nakshatra Festivals
  if (stateEn === 'Kerala') {
    if (ctx.isStarDayToday?.('attukal_pongala')) {
      pushUnique({
        id: 'attukal_pongala',
        nameOr: 'ଆଟ୍ଟୁକାଲ ପୋଙ୍ଗାଲା ମହୋତ୍ସବ (ତିରୁବନନ୍ତପୁରମ୍)',
        nameHi: 'आट्टुकल पोंगाला महापर्व (तिरुवनंतपुरम)',
        nameEn: 'Attukal Pongala',
        type: 'major',
        descriptionOr: 'କୁମ୍ଭମ୍ ମାସ ପୂରମ୍ ନକ୍ଷତ୍ରରେ ତିରୁବନନ୍ତପୁରମ୍ ଆଟ୍ଟୁକାଲ ଭଗବତୀ ମନ୍ଦିରର ବିଶ୍ୱପ୍ରସିଦ୍ଧ ମହିଳା ପୋଙ୍ଗାଲା ଉତ୍ସବ।',
        descriptionHi: 'मलयालम कुंभम मास के पूरम नक्षत्र पर तिरुवनंतपुरम आट्टुकल भगवती मंदिर का विश्वप्रसिद्ध पोंगाला उत्सव।',
        descriptionEn: 'Iconic ten-day Attukal Bhagavathy Temple festival culminating on Pooram star in Kumbham month.',
        isGovernmentHoliday: false,
      });
    }

    if (ctx.isStarDayToday?.('thrissur_pooram')) {
      pushUnique({
        id: 'thrissur_pooram',
        nameOr: 'ତ୍ରିଶୂର ପୂରମ୍ (କେରଳ ମହାମନ୍ଦିର ଉତ୍ସବ)',
        nameHi: 'त्रिशूर पूरम (केरल का प्रसिद्ध मंदिर महोत्सव)',
        nameEn: 'Thrissur Pooram',
        type: 'major',
        descriptionOr: 'ମେଡ଼ମ୍ ମାସ ପୂରମ୍ ନକ୍ଷତ୍ରରେ ତ୍ରିଶୂର ବଡ଼କ୍କୁନ୍ନାଥନ୍ ମନ୍ଦିରର ପ୍ରସିଦ୍ଧ ଗଜ-ଶୋଭାଯାତ୍ରା ଓ ଚେଣ୍ଡା ମେଳମ୍।',
        descriptionHi: 'मेडम मास के पूरम नक्षत्र में त्रिशूर वडक्कुन्नाथन मंदिर का विश्वप्रसिद्ध उत्सव व कुडमाट्टम।',
        descriptionEn: 'Grandest Kerala temple festival celebrated at Vadakkunnathan Temple in Medam under Pooram star.',
        isGovernmentHoliday: false,
      });
    }

    if (ctx.isStarDayToday?.('thiruvonam', 1)) {
      pushUnique({
        id: 'first_onam',
        nameOr: 'ପ୍ରଥମ ଓଣମ୍ — ଉତ୍ରାଡ଼ମ୍ (କେରଳ ସରକାରୀ ଛୁଟି)',
        nameHi: 'प्रथम ओणम — उत्राड़म (केरल राजकीय अवकाश)',
        nameEn: 'First Onam (Uthradam)',
        type: 'major',
        descriptionOr: 'ଥିରୁଭୋଣମ୍ ପୂର୍ବ ଦିନ ଚିଙ୍ଗମ୍ ମାସ ଉତ୍ତରାଷାଢ଼ା ନକ୍ଷତ୍ରରେ ପ୍ରଥମ ଓଣମ୍ ପ୍ରସ୍ତୁତି ଓ ସରକାରୀ ଛୁଟି।',
        descriptionHi: 'तिरुवोणम से एक दिन पूर्व चिंगम मास उत्तराषाढ़ा नक्षत्र पर प्रथम ओणम उत्सव (राजकीय अवकाश)।',
        descriptionEn: 'Onam Eve (Uthradam) officially observed as a State Public Holiday in Kerala ahead of Thiruvonam.',
        isGovernmentHoliday: true,
      });
    }

    if (ctx.isStarDayToday?.('chathayam')) {
      pushUnique({
        id: 'sree_narayana_guru_jayanti',
        nameOr: 'ଶ୍ରୀ ନାରାୟଣ ଗୁରୁ ଜୟନ୍ତୀ (ଚଥୟମ୍)',
        nameHi: 'श्री नारायण गुरु जयंती (चथयम दिवस)',
        nameEn: 'Sree Narayana Guru Jayanti (Chathayam)',
        type: 'major',
        descriptionOr: 'ଚିଙ୍ଗମ୍ ମାସ ଶତଭିଷା (ଚଥୟମ୍) ନକ୍ଷତ୍ରରେ ମହାନ ସମାଜ ସଂସ୍କାରକ ଶ୍ରୀ ନାରାୟଣ ଗୁରୁଙ୍କ ଜନ୍ମ ଜୟନ୍ତୀ (ସରକାରୀ ଛୁଟି)।',
        descriptionHi: 'चिंगम मास शतभिषा नक्षत्र में महान समाज सुधारक श्री नारायण गुरु देव की जन्म जयंती (केरल राजकीय अवकाश)।',
        descriptionEn: 'Official Kerala State Holiday honoring philosopher-saint Sree Narayana Guru on Chathayam Nakshatra in Chingam.',
        isGovernmentHoliday: true,
      });
    }

    // Kanni 5 of the Malayalam calendar: 21 September 2026, 22 September 2027
    if (ctx.malayalamDay?.rashiIdx === 5 && ctx.malayalamDay.solarDay === 5) {
      pushUnique({
        id: 'sree_narayana_guru_samadhi',
        nameOr: 'ଶ୍ରୀ ନାରାୟଣ ଗୁରୁ ସମାଧି ଦିବସ',
        nameHi: 'श्री नारायण गुरु समाधि दिवस',
        nameEn: 'Sree Narayana Guru Samadhi Day',
        type: 'major',
        descriptionOr: 'ମଲୟାଳମ୍ କନ୍ନି ମାସର ୫ ତାରିଖ: ଶ୍ରୀ ନାରାୟଣ ଗୁରୁଙ୍କ ମହାସମାଧି ଦିବସ (କେରଳ ସରକାରୀ ଛୁଟି)।',
        descriptionHi: 'मलयालम कन्नि मास की 5 तारीख: श्री नारायण गुरु का महासमाधि दिवस (केरल राजकीय अवकाश)।',
        descriptionEn: 'Kanni 5 of the Malayalam calendar, the day Sree Narayana Guru attained Samadhi. State holiday in Kerala.',
        isGovernmentHoliday: true,
      });
    }

    if (ctx.isStarDayToday?.('arudra_darshan')) {
      pushUnique({
        id: 'thiruvathira_kerala',
        nameOr: 'ଥିରୁବାଥିରା (ଧନୁ ଆର୍ଦ୍ରା ଦର୍ଶନ)',
        nameHi: 'तिरुवाथिरा (धनु आर्द्रा महोत्सव)',
        nameEn: 'Thiruvathira (Ardra Darshan)',
        type: 'major',
        descriptionOr: 'ଧନୁ ମାସ ଆର୍ଦ୍ରା ନକ୍ଷତ୍ରରେ କେରଳର ପବିତ୍ର ଶିବ-ପାର୍ବତୀ ପୂଜନ ଓ ଥିରୁବାଥିରାକଳି ନୃତ୍ୟ ପର୍ବ।',
        descriptionHi: 'धनु मास आर्द्रा नक्षत्र को केरल में भगवान शिव की आराधना एवं तिरुवाथिराकली लोक उत्सव।',
        descriptionEn: 'Traditional Dhanu month Ardra star festival in Kerala honoring Lord Shiva with Thiruvathirakali dance.',
        isGovernmentHoliday: false,
      });
    }
  }

  // South India Dhanu (Margazhi) Shukla Ekadashi
  if (
    solarRashiIdx === 8 &&
    isShukla &&
    isTithiToday(11) &&
    inStates(stateEn, ['Tamil Nadu', 'Puducherry', 'Andhra Pradesh', 'Telangana', 'Karnataka'])
  ) {
    pushUnique({
      id: 'vaikunta_ekadashi',
      nameOr: 'ବୈକୁଣ୍ଠ ଏକାଦଶୀ (ମୁକ୍କୋଟି ଏକାଦଶୀ)',
      nameHi: 'वैकुंठ एकादशी (मुक्कोटि एकादशी)',
      nameEn: 'Vaikunta Ekadashi (Mukkoti Ekadashi)',
      type: 'major',
      descriptionOr: 'ଧନୁ / ମାର୍ଗଳୀ ମାସ ଶୁକ୍ଳ ଏକାଦଶୀରେ ଶ୍ରୀରଙ୍ଗମ୍, ତିରୁପତି ଓ ଦକ୍ଷିଣ ଭାରତ ବିଷ୍ଣୁ ମନ୍ଦିରରେ ସ୍ୱର୍ଗଦ୍ୱାର ଦର୍ଶନ।',
      descriptionHi: 'धनु / मार्कज़ी शुक्ल एकादशी पर तिरुपति बालाजी, श्रीरंगम व दक्षिण भारतीय मंदिरों में वैकुंठ द्वार दर्शन।',
      descriptionEn: 'Most sacred South Indian Ekadashi marked by opening of the Vaikunta Dwaram at Tirumala & Srirangam.',
      isGovernmentHoliday: false,
    });
  }

  // Dhuleti: the day after the Holika bonfire
  if (ctx.holiDayOf?.('general') === 'colours' && inStates(stateEn, ['Gujarat', 'Dadra and Nagar Haveli and Daman and Diu'])) {
    pushUnique({
      id: 'dhuleti',
      nameOr: 'ଧୁଲେଟୀ (ଗୁଜରାଟ ରଙ୍ଗ ଉତ୍ସବ)',
      nameHi: 'धुलेटी (गुजरात रंगोत्सव)',
      nameEn: 'Dhuleti (Festival of Colors)',
      type: 'major',
      descriptionOr: 'ହୋଳିକା ଦହନ ପରଦିନ ଗୁଜରାଟ ଓ ଦାଦରା-ନଗର ହାବେଳୀ ତଥା ଦମନ-ଦିଉର ମୁଖ୍ୟ ରଙ୍ଗ ଉତ୍ସବ ଧୁଲେଟୀ (ସରକାରୀ ଛୁଟି)।',
      descriptionHi: 'होलिका दहन के अगले दिन गुजरात व दमण-दीव में हर्षोल्लास का रंगोत्सव धुलेटी (राजकीय अवकाश)।',
      descriptionEn: 'Primary day of color festivities (Dhuleti) observed in Gujarat & DNH-DD on the day after Holika Dahan.',
      isGovernmentHoliday: true,
    });
  }

  // 2. Nija Lunar Month Festivals (Amanta/South & West India; lunarMonthId follows engine Purnimanta key)
  if (!isAdhikaMasa) {
    if (lunarMonthId === 'chaitra') {
      if (!isShukla && isTithiToday(20) && stateEn === 'Maharashtra') {
        pushUnique({
          id: 'rang_panchami',
          nameOr: 'ରଙ୍ଗ ପଞ୍ଚମୀ (ମହାରାଷ୍ଟ୍ର ଫାଲ୍‌ଗୁନ ପଞ୍ଚମୀ)',
          nameHi: 'रंग पंचमी (महाराष्ट्र फाल्गुन कृष्ण पंचमी)',
          nameEn: 'Rang Panchami',
          type: 'major',
          descriptionOr: 'ମହାରାଷ୍ଟ୍ରରେ ହୋଲିର ପାଞ୍ଚ ଦିନ ପରେ ପାଳିତ ପାରମ୍ପରିକ ଶ୍ରୀକୃଷ୍ଣ-ରାଧା ରଙ୍ଗ ପଞ୍ଚମୀ ଉତ୍ସବ।',
          descriptionHi: 'महाराष्ट्र में धुलिवंदन के पांच दिन पश्चात मनाया जाने वाला पारंपरिक रंग पंचमी उत्सव।',
          descriptionEn: 'Iconic Maharashtrian color festival celebrated five days after Holi on Amanta Phalguna Krishna Panchami.',
          isGovernmentHoliday: false,
        });
      }
    }

    if (lunarMonthId === 'sravana') {
      // Hyderabad Bonalu ends on the last Sunday of the Telugu month Ashadha; the state holiday is the Monday
      // after it (17 Jul 2023, 29 Jul 2024, 21 Jul 2025, 2 Aug 2027).
      const monday = weekday === 1 ? 0 : 1;
      const isLastMonday =
        stateEn === 'Telangana' &&
        weekday <= 1 &&
        (ctx.sunriseTithiInDays?.(monday) ?? 0) > 15 &&
        (ctx.sunriseTithiInDays?.(monday + 7) ?? 30) <= 15;
      if (isLastMonday) {
        pushUnique({
          id: weekday === 1 ? 'bonalu' : 'bonalu_sunday',
          nameOr: weekday === 1 ? 'ବୋନାଲୁ' : 'ବୋନାଲୁ (ଆଷାଢ଼ର ଶେଷ ରବିବାର)',
          nameHi: weekday === 1 ? 'बोनालु' : 'बोनालु (आषाढ़ का अंतिम रविवार)',
          nameEn: weekday === 1 ? 'Bonalu' : 'Bonalu (last Sunday of Ashadha)',
          type: 'major',
          descriptionOr: 'ହାଇଦ୍ରାବାଦ ଓ ସିକନ୍ଦରାବାଦରେ ମହାକାଳୀ ମନ୍ଦିରକୁ ସଜା ମାଟି ପାତ୍ରରେ ଅନ୍ନ (ବୋନମ୍) ନେବାର ତେଲେଙ୍ଗାନାର ପର୍ବ।',
          descriptionHi: 'हैदराबाद व सिकंदराबाद में महाकाली मंदिर में सजे मिट्टी के पात्र में अन्न (बोनम) चढ़ाने का तेलंगाना का पर्व।',
          descriptionEn: 'Telangana festival: rice cooked in decorated pots (Bonam) is carried to the Mahakali temples of Hyderabad and Secunderabad.',
          isGovernmentHoliday: weekday === 1,
        });
      }
      if (isAmavasyaToday() && inStates(stateEn, ['Maharashtra', 'Goa'])) {
        pushUnique({
          id: 'deepa_amavasya',
          nameOr: 'ଦୀପ ଅମାବାସ୍ୟା (ଗତାରୀ / ଆଷାଢ଼ ଅମାବାସ୍ୟା)',
          nameHi: 'दीप अमावस्या (आषाढ़ अमावस्या दीप पूजन)',
          nameEn: 'Deepa Amavasya (Ashadha Amavasya)',
          type: 'puja',
          descriptionOr: 'ଶ୍ରାବଣ ଆରମ୍ଭ ପୂର୍ବ ଅମାନ୍ତ ଆଷାଢ଼ ଅମାବାସ୍ୟାରେ ମହାରାଷ୍ଟ୍ର ଓ ଗୋଆରେ ପ୍ରଦୀପ ପ୍ରଜ୍ୱଳନ ପୂଜା।',
          descriptionHi: 'श्रावण प्रारंभ से पूर्व अमांत आषाढ़ अमावस्या को महाराष्ट्र व गोवा में दीप पूजन एवं आलोक पर्व।',
          descriptionEn: 'Traditional Maharashtrian & Goan lamp-worship observance on Amanta Ashadha Amavasya welcoming Shravan.',
          isGovernmentHoliday: false,
        });
      }

      if (isAmavasyaToday() && stateEn === 'Karnataka') {
        pushUnique({
          id: 'bheemana_amavasya',
          nameOr: 'ଭୀମନ ଅମାବାସ୍ୟା (କର୍ଣ୍ଣାଟକ ପତି-ସୌଭାଗ୍ୟ ବ୍ରତ)',
          nameHi: 'भीमन अमावस्या (कर्नाटक ज्योति भीमेश्वर व्रत)',
          nameEn: 'Bheemana Amavasya',
          type: 'vrata',
          descriptionOr: 'କର୍ଣ୍ଣାଟକରେ ଅମାନ୍ତ ଆଷାଢ଼ ଅମାବାସ୍ୟାରେ ଭଗବାନ ଶିବ ଓ ପାର୍ବତୀଙ୍କ ପବିତ୍ର ଜ୍ୟୋତି ଭୀମେଶ୍ୱର ବ୍ରତ।',
          descriptionHi: 'कर्नाटक में अमांत आषाढ़ अमावस्या को भगवान शिव व माता पार्वती का पावन भीमन अमावस्या व्रत।',
          descriptionEn: 'Important Karnataka Jyothi Bheemeswara Vrata honoring Lord Shiva & Parvati on Amanta Ashadha Amavasya.',
          isGovernmentHoliday: false,
        });
      }
    }

    if (lunarMonthId === 'bhadraba') {
      if (
        !isShukla &&
        isTithiToday(22) &&
        inStates(stateEn, ['Gujarat', 'Dadra and Nagar Haveli and Daman and Diu'])
      ) {
        pushUnique({
          id: 'shitala_satam',
          nameOr: 'ଶୀତଳା ସାତମ୍ (ଗୁଜରାଟ ଶ୍ରାବଣ ସପ୍ତମୀ)',
          nameHi: 'शीतला सातम (गुजरात श्रावण सप्तमी)',
          nameEn: 'Shitala Satam',
          type: 'puja',
          descriptionOr: 'ଜନ୍ମାଷ୍ଟମୀ ପୂର୍ବ ଦିନ ଅମାନ୍ତ ଶ୍ରାବଣ କୃଷ୍ଣ ସପ୍ତମୀରେ ଗୁଜରାଟର ପାରମ୍ପରିକ ମା’ ଶୀତଳା ପୂଜା (ସାତମ୍-ଆଠମ୍)।',
          descriptionHi: 'जन्माष्टमी के एक दिन पूर्व गुजरात में अमांत श्रावण कृष्ण सप्तमी को माँ शीतला पूजन (सातम-आठम पर्व)।',
          descriptionEn: 'Beloved Gujarati observance honoring Goddess Shitala on the eve of Janmashtami during Satam-Atham.',
          isGovernmentHoliday: false,
        });
      }

      if (isShukla && isTithiToday(3) && stateEn === 'Karnataka') {
        pushUnique({
          id: 'swarna_gowri_habba',
          nameOr: 'ସ୍ୱର୍ଣ୍ଣ ଗୌରୀ ହବ୍ବା (କର୍ଣ୍ଣାଟକ ଗୌରୀ ପର୍ବ)',
          nameHi: 'स्वर्ण गौरी हब्बा (कर्नाटक गौरी पर्व)',
          nameEn: 'Swarna Gowri Habba',
          type: 'major',
          descriptionOr: 'ଗଣେଶ ଚତୁର୍ଥୀ ପୂର୍ବ ଦିନ ଭାଦ୍ରବ ଶୁକ୍ଳ ତୃତୀୟାରେ କର୍ଣ୍ଣାଟକରେ ମାତା ସ୍ୱର୍ଣ୍ଣ ଗୌରୀଙ୍କ ପବିତ୍ର ପୂଜା ଓ ବାଗୀନା ପର୍ବ।',
          descriptionHi: 'गणेश चतुर्थी के एक दिन पूर्व कर्नाटक में माता स्वर्ण गौरी पूजन एवं पारंपरिक बागीना भेंट महापर्व।',
          descriptionEn: 'Major Karnataka festival honoring Goddess Gowri with Baagina offerings a day before Ganesh Chaturthi.',
          isGovernmentHoliday: false,
        });
      }
    }

    if (lunarMonthId === 'kartika') {
      if (!isShukla && isTithiToday(18) && stateEn === 'Andhra Pradesh') {
        pushUnique({
          id: 'atla_tadde',
          nameOr: 'ଅଟଲା ତଦ୍ଦେ (ଆନ୍ଧ୍ରପ୍ରଦେଶ ଗୌରୀ ବ୍ରତ)',
          nameHi: 'अटला तद्दे (आंध्र प्रदेश गौरी व्रत)',
          nameEn: 'Atla Tadde',
          type: 'vrata',
          descriptionOr: 'ଅମାନ୍ତ ଆଶ୍ୱିନ କୃଷ୍ଣ ତୃତୀୟାରେ ଆନ୍ଧ୍ରପ୍ରଦେଶର ମହିଳାମାନଙ୍କ ଗୌରୀ ଦେବୀ ପୂଜା, ଝୁଲା ଓ ଚନ୍ଦ୍ର ଦର୍ଶନ ବ୍ରତ।',
          descriptionHi: 'अमांत आश्विन कृष्ण तृतीया को आंध्र प्रदेश में महिलाओं का पारंपरिक गौरी पूजन व चंद्र दर्शन व्रत।',
          descriptionEn: 'Traditional Andhra Pradesh Krishna Tritiya women festival honoring Goddess Gowri with swings and dosa offerings.',
          isGovernmentHoliday: false,
        });
      }

      if (isShukla && isTithiToday(4) && inStates(stateEn, ['Andhra Pradesh', 'Telangana'])) {
        pushUnique({
          id: 'nagula_chavithi',
          nameOr: 'ନାଗୁଲା ଚବିଥି (କାର୍ତ୍ତିକ ନାଗ ପୂଜା)',
          nameHi: 'नागुला चविथी (तेलुगु नाग पूजन पर्व)',
          nameEn: 'Nagula Chavithi',
          type: 'puja',
          descriptionOr: 'କାର୍ତ୍ତିକ ଶୁକ୍ଳ ଚତୁର୍ଥୀରେ ଆନ୍ଧ୍ର ଓ ତେଲେଙ୍ଗାନାରେ ବଲ୍ମୀକ ପୂଜା ଓ ନାଗ ଦେବତା ଆରାଧନା ପର୍ବ।',
          descriptionHi: 'कार्तिक शुक्ल चतुर्थी को आंध्र प्रदेश व तेलंगाना में नाग देवता एवं वल्मीक पूजन का पावन पर्व।',
          descriptionEn: 'Prominent Kartika Shukla Chaturthi observance across Andhra & Telangana worshipping Naga Devatas.',
          isGovernmentHoliday: false,
        });
      }

      if (isShukla && isTithiToday(6) && inStates(stateEn, ['Tamil Nadu', 'Puducherry'])) {
        pushUnique({
          id: 'skanda_sashti',
          nameOr: 'ସ୍କନ୍ଦ ଷଷ୍ଠୀ (ସୂରସଂହାରମ୍ ମହୋତ୍ସବ)',
          nameHi: 'स्कंद षष्ठी (तिरुचेंदूर सूरसंहारम महापर्व)',
          nameEn: 'Skanda Sashti (Soorasamharam)',
          type: 'major',
          descriptionOr: 'କାର୍ତ୍ତିକ ଶୁକ୍ଳ ଷଷ୍ଠୀରେ ତିରୁଚେନ୍ଦୁର ଓ ତାମିଲନାଡ଼ୁ ମୁରୁଗନ୍ ମନ୍ଦିରମାନଙ୍କରେ ପ୍ରସିଦ୍ଧ ସୂରସଂହାରମ୍ ଓ ସ୍କନ୍ଦ ଷଷ୍ଠୀ ବ୍ରତ।',
          descriptionHi: 'कार्तिक शुक्ल षष्ठी पर तिरुचेंदूर व तमिलनाडु के मुरुगन मंदिरों में पावन सूरसंहारम एवं स्कंद षष्ठी व्रत।',
          descriptionEn: 'Six-day Tamil Murugan fast culminating in Soorasamharam at Tiruchendur on Kartika Shukla Shashthi.',
          isGovernmentHoliday: false,
        });
      }
    }

    if (lunarMonthId === 'margasira') {
      if (!isShukla && isTithiToday(18) && stateEn === 'Karnataka') {
        pushUnique({
          id: 'kanakadasa_jayanti',
          nameOr: 'କନକଦାସ ଜୟନ୍ତୀ (କର୍ଣ୍ଣାଟକ ସରକାରୀ ଛୁଟି)',
          nameHi: 'कनकदास जयंती (कर्नाटक राजकीय अवकाश)',
          nameEn: 'Kanakadasa Jayanti',
          type: 'major',
          descriptionOr: 'ଅମାନ୍ତ କାର୍ତ୍ତିକ କୃଷ୍ଣ ତୃତୀୟାରେ କର୍ଣ୍ଣାଟକର ମହାନ ହରିଦାସ ସନ୍ଥ କବି ଶ୍ରୀ କନକଦାସଙ୍କ ଜନ୍ମ ଜୟନ୍ତୀ (ସରକାରୀ ଛୁଟି)।',
          descriptionHi: 'अमांत कार्तिक कृष्ण तृतीया को कर्नाटक के महान भक्ति संत कवि श्री कनकदास जी की जन्म जयंती (राजकीय अवकाश)।',
          descriptionEn: 'Official Karnataka State Holiday celebrating Saint-Poet Kanakadasa on Amanta Kartika Krishna Tritiya.',
          isGovernmentHoliday: true,
        });
      }

      if (isShukla && isTithiToday(6) && stateEn === 'Maharashtra') {
        pushUnique({
          id: 'champa_shashthi',
          nameOr: 'ଚମ୍ପା ଷଷ୍ଠୀ (ଖଣ୍ଡୋବା ମାର୍ଥାଣ୍ଡ ଭୈରବ ପର୍ବ)',
          nameHi: 'चंपा षष्ठी (श्री खंडोबा महोत्सव, महाराष्ट्र)',
          nameEn: 'Champa Shashthi (Khandoba Festival)',
          type: 'major',
          descriptionOr: 'ମାର୍ଗଶିର ଶୁକ୍ଳ ଷଷ୍ଠୀରେ ଜେଜୁରୀ ଶ୍ରୀ ଖଣ୍ଡୋବା ମହାରାଜଙ୍କ ନବରାତ୍ରୀ ସମାପନ ଓ ଚମ୍ପା ଷଷ୍ଠୀ ମହୋତ୍ସବ।',
          descriptionHi: 'मार्गशीर्ष शुक्ल षष्ठी को जेजुरी श्री खंडोबा महाराज के छह दिवसीय षड्ररात्रि महोत्सव का पावन समापन पर्व।',
          descriptionEn: 'Major Maharashtrian festival concluding Khandoba Navratri at Jejuri on Margashirsha Shukla Shashthi.',
          isGovernmentHoliday: false,
        });
      }

      if (isShukla && isTithiToday(6) && inStates(stateEn, ['Karnataka', 'Andhra Pradesh', 'Telangana'])) {
        pushUnique({
          id: 'subrahmanya_shashthi',
          nameOr: 'ସୁବ୍ରହ୍ମଣ୍ୟ ଷଷ୍ଠୀ (କୁକ୍କେ ସୁବ୍ରହ୍ମଣ୍ୟ ମହୋତ୍ସବ)',
          nameHi: 'सुब्रह्मण्य षष्ठी (कुक्के सुब्रह्मण्य महापर्व)',
          nameEn: 'Subrahmanya Shashthi',
          type: 'puja',
          descriptionOr: 'ମାର୍ଗଶିର ଶୁକ୍ଳ ଷଷ୍ଠୀରେ କୁକ୍କେ ସୁବ୍ରହ୍ମଣ୍ୟ, କର୍ଣ୍ଣାଟକ, ଆନ୍ଧ୍ର ଓ ତେଲେଙ୍ଗାନାରେ ଭଗବାନ ସୁବ୍ରହ୍ମଣ୍ୟଙ୍କ ପବିତ୍ର ପୂଜା।',
          descriptionHi: 'मार्गशीर्ष शुक्ल षष्ठी को कुक्के सुब्रह्मण्य, कर्नाटक, आंध्र व तेलंगाना में भगवान सुब्रह्मण्य स्वामी का विशेष पूजन।',
          descriptionEn: 'Margashirsha Shukla Shashthi dedicated to Lord Subrahmanya across Karnataka, Andhra & Telangana.',
          isGovernmentHoliday: false,
        });
      }

      // Dattatreya was born at dusk: the first evening with Purnima (2024-12-14, 2025-12-04, 2026-12-23)
      if ((ctx.isPurnimaDuskToday ?? isPurnimaToday()) && inStates(stateEn, ['Maharashtra', 'Goa', 'Karnataka'])) {
        pushUnique({
          id: 'datta_jayanti',
          nameOr: 'ଶ୍ରୀ ଦତ୍ତ ଜୟନ୍ତୀ (ମାର୍ଗଶିର ପୂର୍ଣ୍ଣିମା)',
          nameHi: 'श्री दत्त जयंती (मार्गशीर्ष पूर्णिमा)',
          nameEn: 'Shri Datta Jayanti (Margashirsha Purnima)',
          type: 'major',
          descriptionOr: 'ମାର୍ଗଶିର ପୂର୍ଣ୍ଣିମାରେ ମହାରାଷ୍ଟ୍ର, ଗୋଆ ଓ କର୍ଣ୍ଣାଟକର ଗାଣଗାପୁର-ନରସୋବାଚୀ ବାଡ଼ୀରେ ଭଗବାନ ଶ୍ରୀ ଦତ୍ତାତ୍ରେୟ ଜନ୍ମୋତ୍ସବ।',
          descriptionHi: 'मार्गशीर्ष पूर्णिमा को महाराष्ट्र, गोवा व कर्नाटक के औदुंबर व गाणगापुर में भगवान श्री दत्तात्रेय जन्मोत्सव।',
          descriptionEn: 'Grand Margashirsha Purnima birth celebration of Lord Dattatreya across Maharashtra, Goa & Karnataka.',
          isGovernmentHoliday: false,
        });
      }
    }
  }

  // 3. Official Fixed-Date State Foundation, Historical & Public Holidays (Zero Cross-State Mixing)
  if (stateEn === 'Kerala') {
    addFixed(
      0,
      2,
      'mannam_jayanti',
      'ମନ୍ନମ୍ ଜୟନ୍ତୀ (କେରଳ ସରକାରୀ ଛୁଟି)',
      'मन्नम जयंती (केरल राजकीय अवकाश)',
      'Mannam Jayanti',
      '୨ ଜାନୁଆରୀ ମହାନ ସମାଜ ସଂସ୍କାରକ ମନ୍ନଥୁ ପଦ୍ମନାଭନଙ୍କ ଜନ୍ମ ଜୟନ୍ତୀ — କେରଳ ସରକାରୀ ଛୁଟି।',
      '2 जनवरी महान समाज सुधारक मन्नतु पद्मनाभन जी की जयंती — केरल राजकीय अवकाश।',
      'Official Kerala State Holiday honoring social reformer Mannathu Padmanabhan (Jan 2).',
      true
    );

    addFixed(
      7,
      28,
      'ayyankali_jayanti',
      'ମହାତ୍ମା ଆୟଙ୍କାଳୀ ଜୟନ୍ତୀ (କେରଳ ସରକାରୀ ଛୁଟି)',
      'महात्मा अय्यंकाली जयंती (केरल राजकीय अवकाश)',
      'Ayyankali Jayanti',
      '୨୮ ଅଗଷ୍ଟ କେରଳ ନବଜାଗରଣ ପ୍ରଣେତା ମହାତ୍ମା ଆୟଙ୍କାଳୀଙ୍କ ଜନ୍ମ ଜୟନ୍ତୀ — ସରକାରୀ ଛୁଟି।',
      '28 अगस्त केरल नवजागरण के अग्रदूत महात्मा अय्यंकाली की जयंती — केरल राजकीय अवकाश।',
      'Official Kerala State Holiday honoring social pioneer Mahatma Ayyankali (Aug 28).',
      true
    );


  }

  if (inStates(stateEn, ['Andhra Pradesh', 'Telangana'])) {
    addFixed(
      3,
      5,
      'babu_jagjivan_ram_jayanti',
      'ବାବୁ ଜଗଜୀବନ ରାମ ଜୟନ୍ତୀ (ସରକାରୀ ଛୁଟି)',
      'बाबू जगजीवन राम जयंती (राजकीय अवकाश)',
      'Babu Jagjivan Ram Jayanti',
      '୫ ଏପ୍ରିଲ ସାମାଜିକ ନ୍ୟାୟ ପ୍ରଣେତା ବାବୁ ଜଗଜୀବନ ରାମଙ୍କ ଜୟନ୍ତୀ — ଆନ୍ଧ୍ର ଓ ତେଲେଙ୍ଗାନା ସରକାରୀ ଛୁଟି।',
      '5 अप्रैल सामाजिक न्याय के प्रणेता बाबू जगजीवन राम की जयंती — आंध्र प्रदेश व तेलंगाना राजकीय अवकाश।',
      'Official Andhra Pradesh & Telangana State Holiday honoring Babu Jagjivan Ram (Apr 5).',
      true
    );
  }

  if (stateEn === 'Goa') {
    addFixed(
      4,
      30,
      'goa_statehood_day',
      'ଗୋଆ ରାଜ୍ୟତ୍ୱ ଦିବସ (୩୦ ମଇ ୧୯୮୭)',
      'गोवा राज्यत्व दिवस (30 मई 1987)',
      'Goa Statehood Day',
      '୩୦ ମଇ ୧୯୮୭ ଗୋଆ ଭାରତର ୨୫ତମ ପୂର୍ଣ୍ଣ ରାଜ୍ୟ ଗଠନ ଦିବସ।',
      '30 मई 1987 गोवा के 25वें पूर्ण राज्य निर्माण का ऐतिहासिक दिवस।',
      'Commemorates Goa attaining full statehood as India 25th state on May 30, 1987.',
      false
    );

    addFixed(
      5,
      24,
      'sao_joao',
      'ସାଓ ଜୋଆଓ ପର୍ବ (ଗୋଆ ମୌସୁମୀ ଉତ୍ସବ)',
      'साओ जोआओ पर्व (गोवा मानसून उत्सव)',
      'Sao Joao Feast (Goa)',
      '୨୪ ଜୁନ ଗୋଆର ପାରମ୍ପରିକ ମୌସୁମୀ ପୁଷ୍ପ-ମୁକୁଟ ଓ ଜଳୋତ୍ସବ ସାଓ ଜୋଆଓ।',
      '24 जून गोवा का पारंपरिक मानसून पुष्प-मुकुट एवं जल उत्सव साओ जोआओ।',
      'Traditional Goan monsoon fertility feast celebrated on June 24 with floral Kopels.',
      false
    );

    addFixed(
      11,
      3,
      'st_francis_xavier_feast',
      'ସେଣ୍ଟ ଫ୍ରାନ୍ସିସ୍ ଜାଭିୟର ପର୍ବ (ଗୋଆ ସରକାରୀ ଛୁଟି)',
      'सेंट फ्रांसिस ज़ेवियर पर्व (गोवा राजकीय अवकाश)',
      'Feast of St. Francis Xavier',
      '୩ ଡିସେମ୍ବର ପୁରୁଣା ଗୋଆ ବୋମ ଜେସସ୍ ବାସିଲିକା ପର୍ବ — ଗୋଆ ସରକାରୀ ଓ ବ୍ୟାଙ୍କ ଛୁଟି।',
      '3 दिसंबर ओल्ड गोवा बोम जीसस बेसिलिका उत्सव — गोवा राजकीय एवं बैंक अवकाश।',
      'Official Goa State & Bank Holiday observing the Feast of St. Francis Xavier (Dec 3).',
      true
    );
  }

  if (stateEn === 'Tamil Nadu') {
    addFixed(
      6,
      18,
      'tamil_nadu_day',
      'ତାମିଲନାଡ଼ୁ ଦିବସ (୧୮ ଜୁଲାଇ)',
      'तमिलनाडु दिवस (18 जुलाई)',
      'Tamil Nadu Day',
      '୧୮ ଜୁଲାଇ ୧୯୬୭ ମାଡ୍ରାସ ରାଜ୍ୟରୁ ତାମିଲନାଡ଼ୁ ନାମକରଣ ପ୍ରସ୍ତାବର ଐତିହାସିକ ସ୍ମୃତି ଦିବସ।',
      '18 जुलाई 1967 तमिलनाडु राज्य नामकरण प्रस्ताव की ऐतिहासिक स्मृति दिवस।',
      'Official Tamil Nadu Day commemorating the historic July 18, 1967 state renaming resolution.',
      false
    );
  }

  if (stateEn === 'Dadra and Nagar Haveli and Daman and Diu') {
    addFixed(
      7,
      2,
      'dnh_liberation_day',
      'ଦାଦରା ଓ ନଗର ହାବେଳୀ ମୁକ୍ତି ଦିବସ',
      'दादरा और नगर हवेली मुक्ति दिवस',
      'Dadra and Nagar Haveli Liberation Day',
      '୨ ଅଗଷ୍ଟ ୧୯୫୪ ଦାଦରା ଓ ନଗର ହାବେଳୀ ପର୍ତ୍ତୁଗୀଜ ଶାସନରୁ ମୁକ୍ତି ଦିବସ (ସରକାରୀ ଛୁଟି)।',
      '2 अगस्त 1954 दादरा और नगर हवेली का ऐतिहासिक मुक्ति दिवस (राजकीय अवकाश)।',
      'Official UT Holiday commemorating Liberation of Dadra & Nagar Haveli on August 2, 1954.',
      true
    );

    addFixed(
      11,
      19,
      'daman_diu_liberation_day',
      'ଦମନ ଓ ଦିଉ ମୁକ୍ତି ଦିବସ (୧୯ ଡିସେମ୍ବର)',
      'दमण और दीव मुक्ति दिवस (19 दिसंबर)',
      'Daman and Diu Liberation Day',
      '୧୯ ଡିସେମ୍ବର ୧୯୬୧ ଅପରେସନ୍ ବିଜୟ ଦ୍ୱାରା ଦମନ ଓ ଦିଉ ମୁକ୍ତି ଦିବସ (ସରକାରୀ ଛୁଟି)।',
      '19 दिसंबर 1961 ऑपरेशन विजय द्वारा दमण व दीव का ऐतिहासिक मुक्ति दिवस (राजकीय अवकाश)।',
      'Official UT Holiday marking Liberation of Daman and Diu on December 19, 1961.',
      true
    );
  }

  if (stateEn === 'Andhra Pradesh') {
    addFixed(
      10,
      1,
      'ap_formation_day',
      'ଆନ୍ଧ୍ରପ୍ରଦେଶ ରାଜ୍ୟ ଗଠନ ଦିବସ (୧ ନଭେମ୍ବର)',
      'आंध्र प्रदेश राज्य स्थापना दिवस (1 नवंबर)',
      'Andhra Pradesh Formation Day',
      '୧ ନଭେମ୍ବର ୧୯୫୬ ଆନ୍ଧ୍ରପ୍ରଦେଶ ରାଜ୍ୟ ପ୍ରତିଷ୍ଠା ଦିବସ।',
      '1 नवंबर 1956 आंध्र प्रदेश राज्य निर्माण दिवस।',
      'Commemorates the formation of Andhra Pradesh State on November 1, 1956.',
      false
    );
  }

  if (stateEn === 'Puducherry') {
    addFixed(
      10,
      1,
      'puducherry_liberation_day',
      'ପୁଦୁଚେରୀ ମୁକ୍ତି ଦିବସ (୧ ନଭେମ୍ବର)',
      'पुदुचेरी मुक्ति दिवस (1 नवंबर)',
      'Puducherry Liberation Day',
      '୧ ନଭେମ୍ବର ୧୯୫୪ ପୁଦୁଚେରୀ, କାରାଇକଲ, ମାହେ ଓ ୟାନମ୍ ଭାରତୀୟ ସଂଘରେ ବାସ୍ତବ ମିଶ୍ରଣ ମୁକ୍ତି ଦିବସ (ସରକାରୀ ଛୁଟି)।',
      '1 नवंबर 1954 पुदुचेरी के भारतीय संघ में वास्तविक विलय एवं मुक्ति दिवस (राजकीय अवकाश)।',
      'Official Puducherry UT Gazetted Holiday celebrating De Facto Liberation Day (Nov 1, 1954).',
      true
    );
  }

  if (stateEn === 'Lakshadweep') {
    addFixed(
      10,
      1,
      'lakshadweep_day',
      'ଲାକ୍ଷାଦ୍ୱୀପ କେନ୍ଦ୍ରଶାସିତ ପ୍ରଦେଶ ଗଠନ ଦିବସ',
      'लक्षद्वीप केंद्रशासित प्रदेश स्थापना दिवस',
      'Lakshadweep Day',
      '୧ ନଭେମ୍ବର ୧୯୫୬ ଲାକ୍ଷାଦ୍ୱୀପ କେନ୍ଦ୍ରଶାସିତ ପ୍ରଦେଶ ଗଠନ ଦିବସ।',
      '1 नवंबर 1956 लक्षद्वीप केंद्रशासित प्रदेश स्थापना दिवस।',
      'Commemorates the formation of Union Territory of Lakshadweep on November 1, 1956.',
      false
    );
  }
}
