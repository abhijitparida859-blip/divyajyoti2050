import React, { useState, useMemo, useEffect, useRef, useId } from 'react';
import { useI18n } from '../../localization/i18n';
import { createPortal } from 'react-dom';
import {
  ODIA_SOLAR_MONTHS,
  ODISHA_CITIES,
  OdishaCityLocation,
  DynamicOdiaDayInfo,
  calculateOdiaCalendarDay,
  calculateMonthMuhurtas,
  ShubhaMuhurta,
  SRIMANDIR_DAILY_NITI,
  CHHAPANA_BHOGA_LIST,
  calculateEclipsesForYear,
  ODIA_PANJIKA_EDITIONS,
  PAN_INDIA_PANCHANG_EDITIONS,
  ALL_PANCHANG_EDITIONS,
  isPanIndiaPanchangId,
  getPanjikaEditionMetaI18n,
  inferStateFromLocation,
  buildDistrictLocationId,
  getDefaultStateForPanchangEdition,
  getRecommendedPanjikaForState,
  getStateTrilingualName,
  stripStateSuffix,
  formatCityWithState,
  OdiaPanjikaEdition,
  calculatePanjikaComparison,
  PanjikaComparisonEntry,
  calculateNavagrahaSputa,
  NavagrahaSputa,
  GrahaPositionInfo,
  generateVedicSankalpa,
  calculateGhataChakra,
  calculateChoghadiya,
  calculatePlanetaryHoras,
  ChoghadiyaSlot,
  PlanetaryHoraSlot,
  RashiGhataInfo,
  VedicSankalpaData,
  DailyLagnaInfo,
  calculateDailyLagnas,
  SRIMANDIR_32_BESHAS,
  SrimandirBeshaInfo,
  PANJIKA_MIN_YEAR,
  PANJIKA_YEAR_COUNT
} from '../../core/panjika/odia_calendar_engine';

interface VedicStotraItem {
  id: string;
  odishaOnly?: boolean;
  nameOr: string;
  nameHi: string;
  nameEn: string;
  composerOr: string;
  composerHi: string;
  composerEn: string;
  summaryOr: string;
  summaryHi: string;
  summaryEn: string;
  verses: Array<{
    num: number;
    textOr: string;
    textHi: string;
    textEn: string;
  }>;
}

const VEDIC_STOTRA_LIST: VedicStotraItem[] = [
  {
    id: 'ashtakam',
    odishaOnly: true,
    nameOr: 'ଶ୍ରୀ ଜଗନ୍ନାଥ ଅଷ୍ଟକମ୍',
    nameHi: 'श्री जगन्नाथ अष्टकम्',
    nameEn: 'Sri Jagannath Ashtakam',
    composerOr: 'ଆଦି ଶଙ୍କରାଚାର୍ଯ୍ୟ କୃତ',
    composerHi: 'आदि शंकराचार्य विरचित',
    composerEn: 'Composed by Adi Shankaracharya',
    summaryOr: 'ଶ୍ରୀଜଗନ୍ନାଥଙ୍କ ନୟନପଥଗାମୀ ପ୍ରାର୍ଥନାର ୮ଟି ପରମ କଲ୍ୟାଣକାରୀ ଶ୍ଳୋକ।',
    summaryHi: 'भगवान श्रीजगन्नाथ के दर्शन व कृपा हेतु ८ परम कल्याणकारी श्लोक।',
    summaryEn: 'Eight sacred verses invoking the auspicious vision and grace of Lord Jagannath.',
    verses: [
      {
        num: 1,
        textOr: 'କଦାଚିତ୍ କାଳିନ୍ଦୀ ତଟ ବିପିନ ସଙ୍ଗୀତ କରବୋ,\nମୁଦାଭୀରୀ ନାରୀ ବଦନ କମଳା ସ୍ୱାଦ ମଧୁପଃ।\nରମାଶମ୍ଭୁ ବ୍ରହ୍ମାମରପତି ଗଣେଶାର୍ଚ୍ଚିତ ପଦୋ,\nଜଗନ୍ନାଥଃ ସ୍ୱାମୀ ନୟନ ପଥଗାମୀ ଭବତୁ ମେ॥',
        textHi: 'कदाचित् कालिन्दी तट विपिन सङ्गीत तरलो,\nमुदाभीरी नारी वदन कमला स्वाद मधुपः।\nरमाशम्भु ब्रह्मामरपति गणेशार्चित पदो,\nजगन्नाथः स्वामी नयन पथगामी भवतु मे॥',
        textEn: 'Kadachit Kalindi tata vipina sangita taralo,\nMudabhiri nari vadana kamala svada madhupah |\nRama-Shambhu-Brahmamarapati-Ganesarchita pado,\nJagannathah Svami nayana-patha-gami bhavatu me ||'
      },
      {
        num: 2,
        textOr: 'ଭୁଜେ ସବ୍ୟେ ବେଣୁଂ ଶିରସି ଶିଖିପିଞ୍ଛଂ କଟିତଟେ,\nଦୁକୂଳଂ ନେତ୍ରାନ୍ତେ ସହଚର କଟାକ୍ଷଂ ବିଦଧତେ।\nସଦା ଶ୍ରୀମଦ୍ ବୃନ୍ଦାବନ ବସତି ଲୀଳା ପରିଚୟୋ,\nଜଗନ୍ନାଥଃ ସ୍ୱାମୀ ନୟନ ପଥଗାମୀ ଭବତୁ ମେ॥',
        textHi: 'भुजे सव्ये वेणुं शिरसि शिखिपिच्छं कटितटे,\nदुकूलं नेत्रान्ते सहचर कटाक्षं विदधते।\nसदा श्रीमद् वृन्दावन वसति लीला परिचयः,\nजगन्नाथः स्वामी नयन पथगामी भवतु मे॥',
        textEn: 'Bhuje savye venum shirasi shikhi-piccham katitate,\nDukulam netrante sahachara-kataksham vidadhate |\nSada Srimad-Vrindavana-vasati-lila-parichayo,\nJagannathah Svami nayana-patha-gami bhavatu me ||'
      },
      {
        num: 3,
        textOr: 'ମହାମ୍ଭୋଧେସ୍ତୀରେ କନକ ରୁଚିରେ ନୀଳଶିଖରେ,\nବସନ୍ ପ୍ରାସାଦାନ୍ତଃ ସହଜ ବଳଭଦ୍ରେଣ ବଳିନା।\nସୁଭଦ୍ରା ମଧ୍ୟସ୍ଥଃ ସକଳସୁର ସେବାବସରଦୋ,\nଜଗନ୍ନାଥଃ ସ୍ୱାମୀ ନୟନ ପଥଗାମୀ ଭବତୁ ମେ॥',
        textHi: 'महाम्भोधेस्तीरे कनक रुचिरे नीलशिखरे,\nवसन् प्रासादान्तः सहज बलभद्रेण बलिना।\nसुभद्रा मध्यस्थः सकलसुर सेवावसरदो,\nजगन्नाथः स्वामी नयन पथगामी भवतु मे॥',
        textEn: 'Mahambhodhes tire kanaka-ruchire nila-shikhare,\nVasan prasadantah sahaja-Balabhadrena balina |\nSubhadra-madhyasthah sakala-sura-sevavasarado,\nJagannathah Svami nayana-patha-gami bhavatu me ||'
      },
      {
        num: 4,
        textOr: 'କୃପାପାରାବାରଃ ସଜଳ ଜଳଦ ଶ୍ରେଣୀ ରୁଚିରୋ,\nରମାବାଣୀ ରାମଃ ସ୍ଫୁରଦମଳ ପଙ୍କେରୁହ ମୁଖଃ।\nସୁରେନ୍ଦ୍ରୈରାରାଧ୍ୟଃ ଶ୍ରୁତିଗଣ ଶିଖାଗୀତ ଚରିତୋ,\nଜଗନ୍ନାଥଃ ସ୍ୱାମୀ ନୟନ ପଥଗାମୀ ଭବତୁ ମେ॥',
        textHi: 'कृपापारावारः सजल जलद श्रेणी रुचिरो,\nरमावाणी रामः स्फुरदमल पङ्केरुह मुखः।\nसुरेन्द्रैराराध्यः श्रुतिगण शिखागीत चरितो,\nजगन्नाथः स्वामी नयन पथगामी भवतु मे॥',
        textEn: 'Kripa-paravarah sajala-jalada-shreni-ruchiro,\nRama-Vani-Ramah sphurad-amala-pankeruha-mukhah |\nSurendrair aradhyah shruti-gana-shikha-gita-charito,\nJagannathah Svami nayana-patha-gami bhavatu me ||'
      },
      {
        num: 5,
        textOr: 'ରଥାରୂଢ଼ୋ ଗଚ୍ଛନ୍ ପଥି ମିଳିତ ଭୂଦେବ ପଟଳୈଃ,\nସ୍ତୁତି ପ୍ରାଦୁର୍ଭାବଂ ପ୍ରତିପଦମୁପାକର୍ଣ୍ଣ୍ୟ ସଦୟଃ।\nଦୟାସିନ୍ଧୁର୍ବନ୍ଧୁଃ ସକଳ ଜଗତାଂ ସିନ୍ଧୁସୁତୟା,\nଜଗନ୍ନାଥଃ ସ୍ୱାମୀ ନୟନ ପଥଗାମୀ ଭବତୁ ମେ॥',
        textHi: 'रथारूढो गच्छन् पथि मिलित भूदेव पटलैः,\nस्तुति प्रादुर्भावं प्रतिपदमुपाकर्ण्य सदयः।\nदयासिन्धुर्बन्धुः सकल जगतां सिन्धुसुतया,\nजगन्नाथः स्वामी नयन पथगामी भवतु मे॥',
        textEn: 'Ratharudho gacchan pathi milita-bhudeva-patalaih,\nStuti-pradurbhavam pratipadam upakarnya sadayah |\nDaya-sindhur bandhuh sakala-jagatam Sindhu-sutaya,\nJagannathah Svami nayana-patha-gami bhavatu me ||'
      },
      {
        num: 6,
        textOr: 'ପରଂବ୍ରହ୍ମାପୀଡ଼ଃ କୁବଳୟ ଦଳୋତ୍ଫୁଲ୍ଲ ନୟନୋ,\nନିବାସୀ ନୀଳାଦ୍ରୌ ନିହିତ ଚରଣୋଽନନ୍ତ ଶିରସି।\nରସାନନ୍ଦୋ ରାଧା ସରସ ବପୁରାଲିଙ୍ଗନ ସୁଖୋ,\nଜଗନ୍ନାଥଃ ସ୍ୱାମୀ ନୟନ ପଥଗାମୀ ଭବତୁ ମେ॥',
        textHi: 'परंब्रह्मापीडः कुवलय दलोत्फुल्ल नयनो,\nनिवासी नीलाद्रौ निहित चरणोऽनन्त शिरसि।\nरसानन्दो राधा सरस वपुरालिङ्गन सुखो,\nजगन्नाथः स्वामी नयन पथगामी भवतु मे॥',
        textEn: 'Param-brahmapidah kuvalaya-dalotphulla-nayano,\nNivasi Niladrau nihita-charano Ananta-shirasi |\nRasanando Radha-sarasa-vapuralingana-sukho,\nJagannathah Svami nayana-patha-gami bhavatu me ||'
      },
      {
        num: 7,
        textOr: 'ନ ବୈ ୟାଚେ ରାଜ୍ୟଂ ନ ଚ କନକ ମାଣିକ୍ୟ ବିଭବଂ,\nନ ୟାଚେଽହଂ ରମ୍ୟାଂ ସକଳଜନ କାମ୍ୟାଂ ବରବଧୂମ୍।\nସଦା କାଳେ କାଳେ ପ୍ରମଥପତିନା ଗୀତଚରିତୋ,\nଜଗନ୍ନାଥଃ ସ୍ୱାମୀ ନୟନ ପଥଗାମୀ ଭବତୁ ମେ॥',
        textHi: 'न वै याचे राज्यं न च कनक माणिक्य विभवं,\nन याचेऽहं रम्यां सकलजन काम्यां वरवधूम्।\nसदा काले काले प्रमथपतिना गीतचरितो,\nजगन्नाथः स्वामी नयन पथगामी भवतु मे॥',
        textEn: 'Na vai yache rajyam na cha kanaka-manikya-vibhavam,\nNa yache aham ramyam sakala-jana-kamyam varavadhum |\nSada kale kale Pramatha-patina gita-charito,\nJagannathah Svami nayana-patha-gami bhavatu me ||'
      },
      {
        num: 8,
        textOr: 'ହର ତ୍ୱଂ ସଂସାରଂ ଦ୍ରୁତତରମସାରଂ ସୁରପତେ,\nହର ତ୍ୱଂ ପାପାନାଂ ବିତତିମପରାଂ ୟାଦୁପତେ।\nଅହୋ ଦୀନେଽନାଥେ ନିହିତଚରଣୋ ନିଶ୍ଚିତମିଦଂ,\nଜଗନ୍ନାଥଃ ସ୍ୱାମୀ ନୟନ ପଥଗାମୀ ଭବତୁ ମେ॥',
        textHi: 'हर त्वं संसारं द्रुततरमसारं सुरपते,\nहर त्वं पापानां विततिमपरां यादुपते।\nअहो दीनेऽनाथे निहितचरणो निश्चितमिदं,\nजगन्नाथः स्वामी नयन पथगामी भवतु मे॥',
        textEn: 'Hara tvam samsaram drutatara-masaram Surapate,\nHara tvam papanam vitatim aparam Yadupate |\nAho dine anathe nihita-charano nishchitam idam,\nJagannathah Svami nayana-patha-gami bhavatu me ||'
      }
    ]
  },
  {
    id: 'ganesha_vishnu',
    nameOr: 'ଶ୍ରୀ ଗଣେଶ ଓ ବିଷ୍ଣୁ ମଙ୍ଗଳ ସ୍ତୋତ୍ର',
    nameHi: 'श्री गणेश एवं विष्णु मंगल स्तोत्र',
    nameEn: 'Sri Ganesha & Vishnu Mangala Stotram',
    composerOr: 'ପୌରାଣିକ ମଙ୍ଗଳାଚରଣ',
    composerHi: 'पौराणिक मंगलाचरण',
    composerEn: 'Classical Vedic Mangalacharanam',
    summaryOr: 'ସମସ୍ତ ବିଘ୍ନ ନିବାରଣ ଓ ଶୁଭ କାର୍ଯ୍ୟ ସିଦ୍ଧି ପାଇଁ ସର୍ବଭାରତୀୟ ମଙ୍ଗଳ ପ୍ରାର୍ଥନା।',
    summaryHi: 'समस्त विघ्न निवारण एवं शुभ कार्य सिद्धि हेतु सर्वभारतीय मंगल प्रार्थना।',
    summaryEn: 'Universal auspicious invocation to Lord Ganesha and Lord Maha Vishnu for obstacle-free success.',
    verses: [
      {
        num: 1,
        textOr: 'ବକ୍ରତୁଣ୍ଡ ମହାକାୟ ସୂର୍ଯ୍ୟକୋଟି ସମପ୍ରଭ।\nନିର୍ବିଘ୍ନଂ କୁରୁ ମେ ଦେବ ସର୍ବକାର୍ଯ୍ୟେଷୁ ସର୍ବଦା॥',
        textHi: 'वक्रतुण्ड महाकाय सूर्यकोटि समप्रभ।\nनिर्विघ्नं कुरु मे देव सर्वकार्येषु सर्वदा॥',
        textEn: 'Vakratunda Mahakaya Suryakoti Samaprabha |\nNirvighnam kuru me Deva sarva-karyeshu sarvada ||'
      },
      {
        num: 2,
        textOr: 'ଶାନ୍ତାକାରଂ ଭୁଜଗଶୟନଂ ପଦ୍ମନାଭଂ ସୁରେଶଂ,\nବିଶ୍ୱାଧାରଂ ଗଗନସଦୃଶଂ ମେଘବର୍ଣ୍ଣଂ ଶୁଭାଙ୍ଗମ୍।\nଲକ୍ଷ୍ମୀକାନ୍ତଂ କମଳନୟନଂ ଯୋଗିଭିର୍ଧ୍ୟାନଗମ୍ୟଂ,\nବନ୍ଦେ ବିଷ୍ଣୁଂ ଭବଭୟହରଂ ସର୍ବଲୋକୈକନାଥମ୍॥',
        textHi: 'शान्ताकारं भुजगशयनं पद्मनाभं सुरेशं,\nविश्वाधारं गगनसदृशं मेघवर्णं शुभाङ्गम्।\nलक्ष्मीकान्तं कमलनयनं योगिभिर्ध्यानगम्यं,\nवन्दे विष्णुं भवभयहरं सर्वलोकैकनाथम्॥',
        textEn: 'Shantakaram Bhujaga-shayanam Padmanabham Suresham,\nVishvadharam Gagana-sadrisham Megha-varnam Shubhangam |\nLakshmikantam Kamala-nayanam Yogibhir-dhyana-gamyam,\nVande Vishnum Bhava-bhaya-haram Sarva-lokaika-natham ||'
      }
    ]
  },
  {
    id: 'mrityunjaya',
    nameOr: 'ମହାମୃତ୍ୟୁଞ୍ଜୟ ମନ୍ତ୍ର',
    nameHi: 'महामृत्युंजय मंत्र',
    nameEn: 'Maha Mrityunjaya Mantra',
    composerOr: 'ଋଗ୍ବେଦ ସଂହିତା',
    composerHi: 'ऋग्वेद संहिता (७.५९.१२)',
    composerEn: 'Rigveda Samhita (7.59.12)',
    summaryOr: 'ସର୍ବବିଧ ରୋଗ, ଅକାଳ ମୃତ୍ୟୁ ଭୟ ନିବାରକ ଓ ଆୟୁର୍ବର୍ଦ୍ଧକ ସିଦ୍ଧ ଶୈବ ମନ୍ତ୍ର।',
    summaryHi: 'रोग निवारण, दीर्घायु एवं अकाल मृत्यु भय से रक्षा करने वाला सिद्ध वैदिक शिव मंत्र।',
    summaryEn: 'Sacred Rigvedic Rudra mantra for healing, longevity, and fearless inner strength.',
    verses: [
      {
        num: 1,
        textOr: 'ଓଁ ତ୍ର୍ୟମ୍ବକଂ ୟଜାମହେ ସୁଗନ୍ଧିଂ ପୁଷ୍ଟିବର୍ଦ୍ଧନମ୍।\nଉର୍ବାରୁକମିବ ବନ୍ଧନାନ୍ମୃତ୍ୟୋର୍ମୁକ୍ଷୀୟ ମାମୃତାତ୍॥',
        textHi: 'ॐ त्र्यम्बकं यजामहे सुगन्धिं पुष्टिवर्धनम्।\nउर्वारुकमिव बन्धनान्मृत्योर्मुक्षीय मामृतात्॥',
        textEn: 'Om Tryambakam yajamahe sugandhim pushti-vardhanam |\nUrvarukam iva bandhanan mrityor mukshiya mamritat ||'
      }
    ]
  },
  {
    id: 'gayatri',
    nameOr: 'ଗାୟତ୍ରୀ ମହାମନ୍ତ୍ର',
    nameHi: 'गायत्री महामंत्र',
    nameEn: 'Gayatri Maha Mantra',
    composerOr: 'ବିଶ୍ୱାମିତ୍ର ଋଷି ପ୍ରୋକ୍ତ',
    composerHi: 'महर्षि विश्वामित्र दृष्ट (ऋग्वेद ३.६२.१०)',
    composerEn: 'Sage Vishvamitra (Rigveda 3.62.10)',
    summaryOr: 'ସମସ୍ତ ବେଦର ସାର, ବୁଦ୍ଧି ଓ ଆତ୍ମବିଜ୍ଞାନ ଜାଗ୍ରତକାରୀ ଦିବ୍ୟ ସୂର୍ଯ୍ୟ ମନ୍ତ୍ର।',
    summaryHi: 'समस्त वेदों का सार — प्रज्ञा, विवेक और आत्मज्योति जागृत करने वाला सविता महामंत्र।',
    summaryEn: 'Supreme Vedic solar mantra awakening wisdom, clarity, and divine consciousness.',
    verses: [
      {
        num: 1,
        textOr: 'ଓଁ ଭୂର୍ଭୁବଃ ସ୍ୱଃ ତତ୍ସବିତୁର୍ବରେଣ୍ୟଂ\nଭର୍ଗୋ ଦେବସ୍ୟ ଧୀମହି ଧିୟୋ ୟୋ ନଃ ପ୍ରଚୋଦୟାତ୍॥',
        textHi: 'ॐ भूर्भुवः स्वः तत्सवितुर्वरेण्यं\nभर्गो देवस्य धीमहि धियो यो नः प्रचोदयात्॥',
        textEn: 'Om Bhur Bhuvah Svah Tat Savitur Varenyam |\nBhargo Devasya Dhimahi Dhiyo Yo Nah Prachodayat ||'
      }
    ]
  },
  {
    id: 'navagraha',
    nameOr: 'ନବଗ୍ରହ ଶାନ୍ତି ସ୍ତୋତ୍ର',
    nameHi: 'नवग्रह स्तोत्र',
    nameEn: 'Navagraha Stotram',
    composerOr: 'ବ୍ୟାସଦେବ ପ୍ରଣୀତ',
    composerHi: 'महर्षि वेदव्यास प्रणीत',
    composerEn: 'Composed by Sage Vedavyasa',
    summaryOr: 'ରବି, ଚନ୍ଦ୍ର, ମଙ୍ଗଳାଦି ନବଗ୍ରହଙ୍କ ପ୍ରସନ୍ନତା ଓ ଗ୍ରହଦୋଷ ନିବାରଣ ପାଇଁ ନିତ୍ୟ ପଠନୀୟ।',
    summaryHi: 'सूर्य, चंद्र, मंगलादि नवग्रहों की शांति एवं अनुकूलता हेतु नित्य पठनीय स्तोत्र।',
    summaryEn: 'Daily hymn harmonizing all nine celestial planetary influences (Navagrahas).',
    verses: [
      {
        num: 1,
        textOr: 'ନମଃ ସୂର୍ଯ୍ୟାୟ ଚନ୍ଦ୍ରାୟ ମଙ୍ଗଳାୟ ବୁଧାୟ ଚ।\nଗୁରୁ ଶୁକ୍ର ଶନିଭ୍ୟଶ୍ଚ ରାହବେ କେତବେ ନମଃ॥',
        textHi: 'नमः सूर्याय चन्द्राय मङ्गलाय बुधाय च।\nगुरु शुक्र शनिभ्यश्च राहवे केतवे नमः॥',
        textEn: 'Namah Suryaya Chandraya Mangalaya Budhaya cha |\nGuru Shukra Shanibhyash cha Rahave Ketave namah ||'
      }
    ]
  }
];

import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Sun,
  Moon,
  Clock,
  Compass,
  MapPin,
  Search,
  Filter,
  Share2,
  CalendarPlus,
  Printer,
  Calendar as CalendarIcon,
  Layers,
  CheckCircle,
  AlertCircle,
  Flame,
  Award,
  BookOpen,
  Scale,
  X,
  ExternalLink,
  Eye,
  SlidersHorizontal,
  Zap,
  MessageCircle,
  Navigation,
  Volume2,
  VolumeX,
  Copy,
  ShieldAlert,
  Hourglass,
  RotateCcw,
  Info
} from 'lucide-react';
import { OdiaPrintableWallCalendar, PrintOrientation } from './OdiaPrintableWallCalendar';
import {
  CalendarMobileSectionId,
  CalendarMobileStepFooter,
  CalendarMobileTabStrip,
} from './CalendarMobileHub';
import {
  CelestialTithiOrbStage3D,
  LunarSphereMini3D,
  ChoghadiyaDial3D,
  BhachakraLagnaRing3D,
  NavagrahaMandala3D,
  GhataChakraShield3D,
  localizeChoghadiyaSlot,
  localizeLagnaDetails
} from './CelestialPanchangaStage3D';
import {
  getTithiFoodRestrictionI18n,
  getTarabalaChandrabalaI18n,
  getGhataItemI18n,
  YOGA_SHASTRIC_INFO,
  formatOdiaTimeWindow,
  findSrimandirBeshaDay,
  LUNAR_MONTH_TO_GREGORIAN_APPROX
} from '../../core/panjika/odia_calendar_engine';
import { useCommerce } from '../../core/commerce/useCommerce';
import { formatPlanPrice, getPlanBySku } from '../../core/commerce/plans';
import { calculatePanjika } from '../../core/panjika/panjika_engine';
import { getIstCivilDateParts, getIstClockMinutes } from '../../core/astronomy/istTime';
import { useVisibilitySafeInterval } from '../../core/perf/useFrameThrottle';
import { OdiaAdvancedDailyGuidance } from './OdiaAdvancedDailyGuidance';
import { CosmicBackground3D } from '../home/CosmicBackground3D';
import { SevaMandala } from '../home/SevaMandala';
import type { NavTab } from '../layout/NavigationBar';
import {
  requestMobileGPSLocation,
  getSavedUserLocation,
  getRepresentativeLocationForState,
  saveUserLocation,
  LOCATION_CHANGED_EVENT,
  getSavedPanjikaEdition,
  saveSelectedPanjikaEdition,
  PANJIKA_EDITION_CHANGED_EVENT
} from '../../core/geo/mobileLocationService';
import { findMatchingOfficialDistrictForLocation } from '../../core/geo/indiaOfficialDistricts';
import {
  CALENDAR_AD_DELAY_MS,
  hasNativeAndroidAds,
  markCalendarSessionAdShown,
  shouldScheduleCalendarAd,
  showNativeInterstitialAdAsync,
} from '../../core/commerce/adManager';
import { LaunchSessionAdModal } from '../commerce/LaunchSessionAdModal';
import { AllIndiaLocationPickerModal } from './AllIndiaLocationPickerModal';
import { VedicTithiToolsSuite, type VedicTithiToolKey } from './VedicTithiToolsSuite';
import { MuhurtaFinderPanel } from '../todo/MuhurtaFinderPanel';
import {
  localizeSrimandirNiti,
  localizeChhapanaBhoga,
  localizeSrimandirBesha
} from '../../core/panjika/srimandirLocalization';
import {
  getAllIndiaStatesSync,
  getDistrictsForStateSync,
  type GeoTrilingualLabel,
  type IndiaDistrictCentroid,
} from '../../core/geo/indiaOfflineSearch';

type CalendarViewMode = 'month' | 'week' | 'daily' | 'festivals' | 'muhurta' | 'srimandir' | 'eclipses';

const parseAmPmClockTime = (timeStr: string): { h: number; m: number; total: number } | null => {
  if (!timeStr) return null;
  const parts = timeStr.trim().split(/[:\s]/);
  let h = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  const isPM = timeStr.toUpperCase().includes('PM');
  if (isPM && h !== 12) h += 12;
  if (!isPM && h === 12) h = 0;
  return { h, m, total: h * 60 + m };
};

const GREGORIAN_MONTH_NAMES = {
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  hi: ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'],
  or: ['ଜାନୁଆରୀ', 'ଫେବୃଆରୀ', 'ମାର୍ଚ୍ଚ', 'ଏପ୍ରିଲ', 'ମେ', 'ଜୁନ୍', 'ଜୁଲାଇ', 'ଅଗଷ୍ଟ', 'ସେପ୍ଟେମ୍ବର', 'ଅକ୍ଟୋବର', 'ନଭେମ୍ବର', 'ଡିସେମ୍ବର']
};

const SHORT_MONTH_NAMES = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  hi: ['जन', 'फ़र', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुला', 'अग', 'सित', 'अक्टू', 'नव', 'दिस'],
  or: ['ଜାନୁ', 'ଫେବୃ', 'ମାର୍ଚ୍ଚ', 'ଏପ୍ରି', 'ମେ', 'ଜୁନ୍', 'ଜୁଲା', 'ଅଗ', 'ସେପ୍ଟ', 'ଅକ୍ଟୋ', 'ନଭେ', 'ଡିସେ']
};

/**
 * Strips long verbose parenthetical notes ONLY for compact calendar grid pills
 * so every single word stays crisp, readable, and never truncates into illegible gibberish.
 * Full names remain visible in tooltips, Mobile Quick Summary, Agenda List, and Day Inspector.
 */
const getCompactCellLabel = (raw: string): string => {
  if (!raw) return '';
  const noParen = raw.replace(/\s*\([^)]*\)/g, '').replace(/\s*\/.*$/, '').trim();
  return noParen.length >= 4 ? noParen : raw.trim();
};

const getConciseLunarMonth = (
  info: DynamicOdiaDayInfo,
  lang: 'or' | 'hi' | 'en'
): string => {
  const raw = info.lunarMonthName[lang] || '';
  return raw
    .replace(/\s*\((?:ଅମାନ୍ତ|अमांत|Amanta)\)/gi, '')
    .replace(/\s*(?:ଚାନ୍ଦ୍ରମାସ|चंद्र मास|Lunar Month|ମାସ|मास)/gi, '')
    .trim();
};

const getNonOdishaPrimaryBadge = (
  info: DynamicOdiaDayInfo,
  lang: 'or' | 'hi' | 'en'
): string => {
  if (info.regionalCalendar?.isSolarPrimary) {
    return info.regionalCalendar.compactCellBadge[lang];
  }
  return getConciseLunarMonth(info, lang);
};

const getCompactPakshaTithiCode = (
  info: DynamicOdiaDayInfo,
  lang: 'or' | 'hi' | 'en',
  fmtNum: (n: number | string) => string
): string => {
  const step = ((info.tithiNumber - 1) % 15) + 1;
  const pk = info.isShukla
    ? lang === 'or'
      ? 'ଶୁ'
      : lang === 'hi'
      ? 'शु'
      : 'S'
    : lang === 'or'
    ? 'କୃ'
    : lang === 'hi'
    ? 'कृ'
    : 'K';
  const numStr = lang === 'en' ? String(step) : fmtNum(step);
  return `${pk}.${numStr}`;
};

/**
 * Ultra-lightweight pure-SVG astronomical moon phase glyph for the 31 calendar cells.
 * Zero <defs>, zero <radialGradient>, zero CSS drop-shadow filters -> 0.01ms GPU cost!
 */
const FastMoonPhaseGlyph = React.memo<{ moonPhase: number; isShukla: boolean; size?: number }>(
  ({ moonPhase, isShukla, size = 14 }) => {
    const k = Math.max(0.02, Math.min(0.98, moonPhase));
    const r = 42;
    const cx = 50;
    const cy = 50;
    const rx = Math.abs(1 - 2 * k) * r;
    const sweepTerminator = k < 0.5 ? (isShukla ? 0 : 1) : (isShukla ? 1 : 0);
    const sweepOuter = isShukla ? 1 : 0;
    const litPath =
      k >= 0.96
        ? `M ${cx - r} ${cy} A ${r} ${r} 0 1 0 ${cx + r} ${cy} A ${r} ${r} 0 1 0 ${cx - r} ${cy} Z`
        : k <= 0.04
        ? ''
        : `M ${cx} ${cy - r} A ${r} ${r} 0 0 ${sweepOuter} ${cx} ${cy + r} A ${rx} ${r} 0 0 ${sweepTerminator} ${cx} ${cy - r} Z`;

    return (
      <svg
        viewBox="0 0 100 100"
        width={size}
        height={size}
        className="shrink-0"
        aria-hidden="true"
      >
        <circle cx={cx} cy={cy} r={r} fill="#1e293b" stroke="rgba(148,163,184,0.45)" strokeWidth="4" />
        {litPath && <path d={litPath} fill="#fcd34d" />}
      </svg>
    );
  }
);
FastMoonPhaseGlyph.displayName = 'FastMoonPhaseGlyph';

export interface OdiaCalendarViewProps {
  onNavigate?: (tab: NavTab) => void;
}

export const OdiaCalendarView: React.FC<OdiaCalendarViewProps> = ({ onNavigate }) => {
  const { t, language, formatNumber, tTithiFromKey, tVaara, formatTime, tNakshatra, tYoga, tKarana, tGraha } = useI18n();
  const commerce = useCommerce();
  const malaUid = useId().replace(/:/g, '');
  const personalPrintPlan = getPlanBySku('calendar_print_personal_5');
  const businessPrintPlan = getPlanBySku('calendar_print_business_5');
  const personalPrintPriceLabel = personalPrintPlan
    ? formatNumber(formatPlanPrice(personalPrintPlan, commerce.currency))
    : language === 'or' ? '₹୨୦' : language === 'hi' ? '₹२०' : '₹20';
  const businessPrintPriceLabel = businessPrintPlan
    ? formatNumber(formatPlanPrice(businessPrintPlan, commerce.currency))
    : language === 'or' ? '₹୯୯' : language === 'hi' ? '₹९९' : '₹99';

  const navigateToTab = (tab: NavTab) => {
    if (onNavigate) {
      onNavigate(tab);
      return;
    }
    if (typeof window !== 'undefined') {
      try {
        window.location.hash = tab;
        window.dispatchEvent(new HashChangeEvent('hashchange'));
      } catch {
        /* ignore */
      }
    }
  };

  const [controlledTithiTool, setControlledTithiTool] = useState<VedicTithiToolKey>('status');
  const [tithiToolSignal, setTithiToolSignal] = useState<number>(0);

  const jumpToTithiTool = (tool: VedicTithiToolKey) => {
    setControlledTithiTool(tool);
    setTithiToolSignal((n) => n + 1);
    setViewMode('month');
    setMobileHubSection('studio');
    if (typeof document !== 'undefined') {
      setTimeout(() => {
        document.getElementById('vedic-tithi-tools-suite')?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      }, 90);
    }
  };

  const [liveNow, setLiveNow] = useState<Date>(() => new Date());
  useVisibilitySafeInterval(() => setLiveNow(new Date()), 60000);
  const liveIstParts = useMemo(() => getIstCivilDateParts(liveNow), [liveNow]);
  const liveIstClockMinutes = useMemo(() => getIstClockMinutes(liveNow), [liveNow]);
  const today = useMemo(
    () => new Date(liveIstParts.year, liveIstParts.month, liveIstParts.day),
    [liveIstParts.year, liveIstParts.month, liveIstParts.day]
  );
  const [selectedChoghadiyaSlotIdx, setSelectedChoghadiyaSlotIdx] = useState<number | null>(null);
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(false);
  const [mobileHubSection, setMobileHubSection] = useState<CalendarMobileSectionId>('day');
  const [mobileAllMode, setMobileAllMode] = useState<boolean>(false);
  const [mobileControlsOpen, setMobileControlsOpen] = useState<boolean>(false);
  const [disclaimerOpenMobile, setDisclaimerOpenMobile] = useState<boolean>(false);
  const [stickyHeaderHeight, setStickyHeaderHeight] = useState<number>(84);
  const mobileHubAnchorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(max-width: 1023px)');
    const applyMatch = () => setIsMobileViewport(mq.matches);
    applyMatch();
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', applyMatch);
      return () => mq.removeEventListener('change', applyMatch);
    }
    mq.addListener(applyMatch);
    return () => mq.removeListener(applyMatch);
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    const measure = () => {
      const hdr = document.querySelector('[data-testid="app-sticky-header"]') as HTMLElement | null;
      if (hdr) {
        const h = Math.round(hdr.getBoundingClientRect().height);
        if (h > 0) setStickyHeaderHeight(h);
      }
    };
    measure();
    window.addEventListener('resize', measure);
    const hdr = document.querySelector('[data-testid="app-sticky-header"]') as HTMLElement | null;
    const ro = hdr && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (hdr && ro) ro.observe(hdr);
    return () => {
      window.removeEventListener('resize', measure);
      if (ro) ro.disconnect();
    };
  }, []);

  const [currentYear, setCurrentYear] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const y = params.get('year');
      if (y && !isNaN(Number(y))) {
        const parsedY = Math.trunc(Number(y));
        const maxY = PANJIKA_MIN_YEAR + PANJIKA_YEAR_COUNT - 1;
        return Math.min(Math.max(parsedY, PANJIKA_MIN_YEAR), maxY);
      }
    }
    return today.getFullYear();
  });
  const [currentMonth, setCurrentMonth] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const m = params.get('month');
      if (m && !isNaN(Number(m))) {
        const parsedM = Math.trunc(Number(m));
        return Math.min(Math.max(parsedM, 0), 11);
      }
    }
    return today.getMonth();
  });
  const [selectedDay, setSelectedDay] = useState<number>(today.getDate());
  const [selectedCity, setSelectedCity] = useState<OdishaCityLocation>(() => getSavedUserLocation() || ODISHA_CITIES[0]); // Saved or Default Puri
  const [isLocatingGPS, setIsLocatingGPS] = useState<boolean>(false);
  const [isDistrictPickerOpen, setIsDistrictPickerOpen] = useState<boolean>(false);
  const [selectedPanjika, setSelectedPanjika] = useState<OdiaPanjikaEdition>(() => {
    const initCity = getSavedUserLocation() || ODISHA_CITIES[0];
    const initState = inferStateFromLocation(initCity);
    const savedId = getSavedPanjikaEdition();
    const hit = savedId ? ALL_PANCHANG_EDITIONS.find(p => p.id === savedId) : undefined;
    if (hit && (initState === 'Odisha' ? !isPanIndiaPanchangId(hit.id) : isPanIndiaPanchangId(hit.id))) {
      return hit;
    }
    const recId = getRecommendedPanjikaForState(initState);
    return ALL_PANCHANG_EDITIONS.find(p => p.id === recId) || ODIA_PANJIKA_EDITIONS[0];
  });
  const selectedStateEn = useMemo(() => inferStateFromLocation(selectedCity), [selectedCity]);
  const isOdishaState = selectedStateEn === 'Odisha';
  const selectedStateLabel = useMemo(() => getStateTrilingualName(selectedStateEn), [selectedStateEn]);
  const isPanIndiaEdition = isPanIndiaPanchangId(selectedPanjika.id);
  const activePanjikaMeta = getPanjikaEditionMetaI18n(selectedPanjika, language);
  const allIndiaStates: GeoTrilingualLabel[] = useMemo(() => getAllIndiaStatesSync(), []);
  const stateDistricts: IndiaDistrictCentroid[] = useMemo(
    () => getDistrictsForStateSync(selectedStateEn),
    [selectedStateEn]
  );
  const matchedCalendarDistrict = useMemo(
    () => findMatchingOfficialDistrictForLocation(selectedStateEn, selectedCity),
    [selectedStateEn, selectedCity]
  );
  const selectedDistrictOptionId = useMemo(() => {
    if (matchedCalendarDistrict) {
      return buildDistrictLocationId(selectedStateEn, matchedCalendarDistrict.en);
    }
    return stateDistricts[0]
      ? buildDistrictLocationId(selectedStateEn, stateDistricts[0].en)
      : '';
  }, [matchedCalendarDistrict, selectedStateEn, stateDistricts]);
  const [viewMode, setViewMode] = useState<CalendarViewMode>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const v = params.get('view');
      if (v && ['month', 'week', 'daily', 'festivals', 'muhurta', 'srimandir', 'eclipses'].includes(v)) {
        return v as CalendarViewMode;
      }
    }
    return 'month';
  });
  useEffect(() => {
    if (!isOdishaState && viewMode === 'srimandir') {
      setViewMode('month');
    }
  }, [isOdishaState, viewMode]);
  const [inspectorTab, setInspectorTab] = useState<'panchanga' | 'choghadiya' | 'lagna' | 'ghata' | 'sankalpa' | 'astrology' | 'navagraha'>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get('tab');
      if (tabParam && ['panchanga', 'choghadiya', 'lagna', 'ghata', 'sankalpa', 'astrology', 'navagraha'].includes(tabParam)) {
        return tabParam as 'panchanga' | 'choghadiya' | 'lagna' | 'ghata' | 'sankalpa' | 'astrology' | 'navagraha';
      }
    }
    return 'panchanga';
  });

  // Advanced Vedic Features States: Choghadiya, Ghata Chakra & Sankalpa
  const [choghadiyaViewPeriod, setChoghadiyaViewPeriod] = useState<'day' | 'night' | 'hora'>(() => {
    // Smart default: if opening at night (after ~6 PM or before ~5:30 AM IST), start on Night Choghadiya
    const minsNow = getIstClockMinutes(new Date());
    return minsNow >= 18 * 60 || minsNow < 5 * 60 + 30 ? 'night' : 'day';
  });
  const choghadiyaUserPickedRef = useRef<boolean>(false);
  const [selectedGhataRashiIdx, setSelectedGhataRashiIdx] = useState<number>(0); // 0 = Mesha
  const [sankalpaDevoteeName, setSankalpaDevoteeName] = useState<string>('');
  const [sankalpaGotra, setSankalpaGotra] = useState<string>('');
  const [sankalpaPurpose, setSankalpaPurpose] = useState<string>('daily_puja');
  const [isPlayingSankalpaAudio, setIsPlayingSankalpaAudio] = useState<boolean>(false);
  const [sankalpaMode, setSankalpaMode] = useState<'sankalpa' | 'stotras'>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const sm = params.get('sankalpaMode');
      if (sm && ['sankalpa', 'stotras'].includes(sm)) return sm as 'sankalpa' | 'stotras';
    }
    return 'sankalpa';
  });
  const [selectedStotraId, setSelectedStotraId] = useState<string>(() => {
    const initLoc = getSavedUserLocation() || ODISHA_CITIES[0];
    return inferStateFromLocation(initLoc) === 'Odisha' ? 'ashtakam' : 'ganesha_vishnu';
  });
  useEffect(() => {
    if (!isOdishaState && selectedStotraId === 'ashtakam') {
      setSelectedStotraId('ganesha_vishnu');
    }
  }, [isOdishaState, selectedStotraId]);

  // Bidirectional sync when user selects a city/district/PIN on the Front Page (PanjikaView)
  const prevSyncedStateRef = useRef<string>(inferStateFromLocation(selectedCity));
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return;
    const syncLocationFromExternal = (ev: Event) => {
      const custom = ev as CustomEvent<OdishaCityLocation>;
      const loc = custom?.detail && typeof custom.detail === 'object'
        ? custom.detail
        : getSavedUserLocation();
      if (!loc) return;
      const nextSt = inferStateFromLocation(loc);
      const stateChanged = nextSt !== prevSyncedStateRef.current;
      prevSyncedStateRef.current = nextSt;
      setSelectedCity((prev) =>
        prev.id === loc.id && prev.lat === loc.lat && prev.lon === loc.lon && inferStateFromLocation(prev) === nextSt
          ? prev
          : loc
      );
      if (nextSt !== 'Odisha') {
        const recId = getRecommendedPanjikaForState(nextSt);
        const recEd = ALL_PANCHANG_EDITIONS.find((p) => p.id === recId);
        if (recEd) {
          setSelectedPanjika((prev) => (stateChanged || !isPanIndiaPanchangId(prev.id) ? recEd : prev));
        }
        setSelectedStotraId((prev) => (prev === 'ashtakam' ? 'ganesha_vishnu' : prev));
      } else {
        setSelectedPanjika((prev) => (isPanIndiaPanchangId(prev.id) ? ODIA_PANJIKA_EDITIONS[0] : prev));
      }
    };
    const syncEditionFromExternal = (ev: Event) => {
      const custom = ev as CustomEvent<string>;
      const edId = typeof custom?.detail === 'string' ? custom.detail : getSavedPanjikaEdition();
      if (!edId) return;
      const hit = ALL_PANCHANG_EDITIONS.find((p) => p.id === edId);
      if (hit) {
        setSelectedPanjika((prev) => (prev.id === hit.id ? prev : hit));
      }
    };
    window.addEventListener(LOCATION_CHANGED_EVENT, syncLocationFromExternal);
    window.addEventListener(PANJIKA_EDITION_CHANGED_EVENT, syncEditionFromExternal);
    window.addEventListener('storage', syncLocationFromExternal);
    window.addEventListener('storage', syncEditionFromExternal);
    return () => {
      window.removeEventListener(LOCATION_CHANGED_EVENT, syncLocationFromExternal);
      window.removeEventListener(PANJIKA_EDITION_CHANGED_EVENT, syncEditionFromExternal);
      window.removeEventListener('storage', syncLocationFromExternal);
      window.removeEventListener('storage', syncEditionFromExternal);
    };
  }, []);
  const [japaTarget, setJapaTarget] = useState<number>(1);
  const [currentJapaCount, setCurrentJapaCount] = useState<number>(0);

  // Interactive Month Grid Filter, Layout Mode (Grid / Mobile-Friendly List) & Tithi Search
  const [gridFilter, setGridFilter] = useState<'all' | 'ekadashi' | 'purnima_amavasya' | 'sankranti' | 'besha' | 'muhurta' | 'holiday' | 'bank'>('all');
  const [gridSearchQuery, setGridSearchQuery] = useState<string>('');
  const [monthLayoutMode, setMonthLayoutMode] = useState<'grid' | 'list'>('grid');

  // 6 Panjikas Comparison Matrix Modal
  const [isPanjikaCompareOpen, setIsPanjikaCompareOpen] = useState<boolean>(false);

  // Festival search & filter states
  const [festivalSearchQuery, setFestivalSearchQuery] = useState<string>('');
  const [festivalFilterType, setFestivalFilterType] = useState<'all' | 'major' | 'ekadashi' | 'sankranti' | 'jagannath' | 'holiday'>('all');
  const [copiedToast, setCopiedToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showCalendarToast = (msg: string, durationMs = 2800) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setCopiedToast(msg);
    toastTimerRef.current = setTimeout(() => {
      setCopiedToast(null);
      toastTimerRef.current = null;
    }, durationMs);
  };
  const [isPrintPreviewOpen, setIsPrintPreviewOpen] = useState<boolean>(false);
  const [printOrientation, setPrintOrientation] = useState<PrintOrientation>('auto');
  const [calendarAdOpen, setCalendarAdOpen] = useState<boolean>(false);

  // Calendar Page 5-Second Session Ad (1 ad per session for Free users; skipped for PRO/Acharya)
  useEffect(() => {
    if (typeof window === 'undefined' || !shouldScheduleCalendarAd()) return;
    const timer = window.setTimeout(async () => {
      if (!shouldScheduleCalendarAd()) return;
      markCalendarSessionAdShown();
      if (hasNativeAndroidAds() || window.AndroidAdBridge?.showInterstitialAd) {
        await showNativeInterstitialAdAsync('calendar_open');
      } else {
        setCalendarAdOpen(true);
      }
    }, CALENDAR_AD_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, []);

  // Muhurta, Srimandir & 3D state hooks
  const [muhurtaFilterType, setMuhurtaFilterType] = useState<'all' | 'vivaha' | 'bratopanayana' | 'gruhapravesha' | 'vahana' | 'vyavasaya' | 'namakarana' | 'bhoomipuja'>('all');
  const [srimandirTab, setSrimandirTab] = useState<'niti' | 'bhoga' | 'besha'>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const s = params.get('srimandirTab');
      if (s && ['niti', 'bhoga', 'besha'].includes(s)) return s as 'niti' | 'bhoga' | 'besha';
    }
    return 'niti';
  });
  const [bhogaSearchQuery, setBhogaSearchQuery] = useState<string>('');
  const [bhogaCategoryFilter, setBhogaCategoryFilter] = useState<'all' | 'sukhila' | 'sankhudi' | 'dugdhajata'>('all');
  const [beshaSearchQuery, setBeshaSearchQuery] = useState<string>('');
  const [eclipseFilterYear, setEclipseFilterYear] = useState<number>(currentYear);

  // Sync eclipse year cleanly when user changes primary calendar year
  useEffect(() => {
    setEclipseFilterYear(currentYear);
  }, [currentYear]);

  // Month metadata
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDayWeekday = new Date(currentYear, currentMonth, 1).getDay(); // 0 = Sun

  // Ensure selectedDay stays within month bounds
  useEffect(() => {
    if (selectedDay > daysInMonth) {
      setSelectedDay(daysInMonth);
    }
  }, [daysInMonth, selectedDay]);

  // Compute all day panjika infos for the current month FIRST (shared by monthMuhurtas — zero duplicate computation!)
  const monthDays = useMemo(() => {
    const list: DynamicOdiaDayInfo[] = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(currentYear, currentMonth, d);
      list.push(calculateOdiaCalendarDay(dt, selectedCity.lat, selectedCity.lon, selectedPanjika.id, selectedStateEn));
    }
    return list;
  }, [currentYear, currentMonth, daysInMonth, selectedCity, selectedPanjika, selectedStateEn]);

  // Calculate Shubha Muhurtas reusing already-computed monthDays (0 redundant day calculations!)
  const monthMuhurtas = useMemo(() => {
    return calculateMonthMuhurtas(
      currentYear,
      currentMonth,
      selectedCity.lat,
      selectedCity.lon,
      selectedPanjika.id,
      monthDays,
      selectedStateEn
    );
  }, [currentYear, currentMonth, selectedCity, selectedPanjika, monthDays, selectedStateEn]);

  // Memoized per-category counts for filter pills (avoids 6x .filter() on every React render)
  const monthFilterCounts = useMemo(() => {
    let ekadashi = 0;
    let purnimaAmavasya = 0;
    let sankranti = 0;
    let besha = 0;
    let holiday = 0;
    let bank = 0;
    const muhurtaDaySet = new Set(monthMuhurtas.map(m => m.date.getDate()));
    let muhurta = 0;
    for (const d of monthDays) {
      if (d.isEkadashi) ekadashi++;
      if (d.isPurnima || d.isAmavasya) purnimaAmavasya++;
      if (d.isSankranti) sankranti++;
      if (isOdishaState && d.jagannathBesha) besha++;
      const hasGovt = d.festivals.some(f => f.isGovernmentHoliday);
      if (hasGovt) holiday++;
      if (d.isSecondOrFourthSaturday || hasGovt) bank++;
      if (muhurtaDaySet.has(d.dayOfMonth)) muhurta++;
    }
    return { ekadashi, purnimaAmavasya, sankranti, besha, muhurta, holiday, bank };
  }, [monthDays, monthMuhurtas, isOdishaState]);

  // Perpetual year dropdown options (1900–2150 + dynamically includes currentYear even beyond 2150!)
  const perpetualYearOptions = useMemo(() => {
    const minY = Math.min(PANJIKA_MIN_YEAR, currentYear);
    const maxY = Math.max(PANJIKA_MIN_YEAR + PANJIKA_YEAR_COUNT - 1, currentYear);
    const years: number[] = [];
    for (let y = minY; y <= maxY; y++) years.push(y);
    return years;
  }, [currentYear]);

  // Filtered Muhurtas
  const filteredMuhurtas = useMemo(() => {
    if (muhurtaFilterType === 'all') return monthMuhurtas;
    return monthMuhurtas.filter(m => m.type === muhurtaFilterType);
  }, [monthMuhurtas, muhurtaFilterType]);

  // Real-time Astronomical Eclipses for the selected year & city (1950–2050+ future-proof!)
  const yearEclipses = useMemo(() => {
    if (viewMode !== 'eclipses') return [];
    const targetYr = eclipseFilterYear || currentYear;
    const isAmanta = selectedPanjika.id === 'amanta_west_south';
    return calculateEclipsesForYear(targetYr, selectedCity.lat, selectedCity.lon, isAmanta);
  }, [viewMode, eclipseFilterYear, currentYear, selectedCity.lat, selectedCity.lon, selectedPanjika.id]);

  // Filtered 56 Bhogas (matches Odia, Hindi, and English names & localized ingredients)
  const filteredBhogas = useMemo(() => {
    return CHHAPANA_BHOGA_LIST.filter(b => {
      const matchCat = bhogaCategoryFilter === 'all' || b.category === bhogaCategoryFilter;
      const q = bhogaSearchQuery.toLowerCase().trim();
      if (!q) return matchCat;
      const loc = localizeChhapanaBhoga(b, language);
      const matchQ =
        b.nameOr.toLowerCase().includes(q) ||
        b.nameHi.toLowerCase().includes(q) ||
        b.nameEn.toLowerCase().includes(q) ||
        b.mainIngredients.toLowerCase().includes(q) ||
        loc.ingredients.toLowerCase().includes(q) ||
        loc.significance.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [bhogaSearchQuery, bhogaCategoryFilter, language]);

  // Filtered 32 Sacred Beshas (matches Odia, Hindi, and English localized details)
  const filteredBeshas = useMemo(() => {
    return SRIMANDIR_32_BESHAS.filter(b => {
      const q = beshaSearchQuery.toLowerCase().trim();
      if (!q) return true;
      const loc = localizeSrimandirBesha(b, language);
      return (
        b.nameOr.toLowerCase().includes(q) ||
        b.nameHi.toLowerCase().includes(q) ||
        b.nameEn.toLowerCase().includes(q) ||
        b.occasionOr.toLowerCase().includes(q) ||
        b.monthNameOr.toLowerCase().includes(q) ||
        b.attireOr.toLowerCase().includes(q) ||
        b.significanceOr.toLowerCase().includes(q) ||
        loc.occasion.toLowerCase().includes(q) ||
        loc.season.toLowerCase().includes(q) ||
        loc.attire.toLowerCase().includes(q) ||
        loc.significance.toLowerCase().includes(q)
      );
    });
  }, [beshaSearchQuery, language]);

  // Swipe navigation ref
  const touchStartX = useRef<number>(0);
  const touchStartY = useRef<number>(0);
  const touchIgnoreSwipe = useRef<boolean>(false);

  // Selected day full details
  const selectedDayInfo = useMemo(() => {
    const clampedDay = Math.min(Math.max(1, selectedDay || 1), daysInMonth);
    const target = monthDays.find(d => d.dayOfMonth === clampedDay);
    if (target) return target;
    const dt = new Date(currentYear, currentMonth, clampedDay);
    return calculateOdiaCalendarDay(dt, selectedCity.lat, selectedCity.lon, selectedPanjika.id, selectedStateEn);
  }, [monthDays, selectedDay, daysInMonth, currentYear, currentMonth, selectedCity, selectedPanjika, selectedStateEn]);

  // Canonical Panjika Comparison Data — LAZILY computed ONLY when modal is open!
  const panjikaComparisonList = useMemo(() => {
    if (!isPanjikaCompareOpen) return [];
    return calculatePanjikaComparison(selectedDayInfo.date, selectedCity.lat, selectedCity.lon, selectedStateEn);
  }, [isPanjikaCompareOpen, selectedDayInfo, selectedCity, selectedStateEn]);

  // Live IST alignment for today vs non-today inspection (no fake Live badges on other dates)
  const isSelectedToday = useMemo(() => (
    selectedDayInfo.gregorianYear === liveIstParts.year &&
    selectedDayInfo.gregorianMonth === liveIstParts.month &&
    selectedDayInfo.dayOfMonth === liveIstParts.day
  ), [selectedDayInfo, liveIstParts.year, liveIstParts.month, liveIstParts.day]);

  // Live current-instant Panjika synced with Header & Page 1 (PanjikaView) so Tithi transitions (e.g. Chaturthi -> Panchami) match everywhere
  const liveNowPanjika = useMemo(
    () => calculatePanjika(liveNow, selectedCity.lat, selectedCity.lon),
    [liveNow, selectedCity.lat, selectedCity.lon]
  );
  const selectedSunriseMinutes = useMemo(
    () => parseAmPmClockTime(selectedDayInfo.panjika.sunrise)?.total ?? 360,
    [selectedDayInfo.panjika.sunrise]
  );
  // Pre-sunrise (00:00–sunrise) belongs to the previous Vedic day; only apply live Tithi override once today's sunrise has occurred.
  const canApplyLiveTodayOverride = isSelectedToday && liveIstClockMinutes >= selectedSunriseMinutes;
  const liveTodayPanjika = canApplyLiveTodayOverride ? liveNowPanjika : null;
  const hasLiveTithiTransitioned = Boolean(
    canApplyLiveTodayOverride && liveNowPanjika.tithi.nameKey !== selectedDayInfo.panjika.tithi.nameKey
  );
  const activeDayPanjika = canApplyLiveTodayOverride ? liveNowPanjika : selectedDayInfo.panjika;
  const activeDayIsShukla = activeDayPanjika.tithi.paksha === 'Shukla';
  const activeDaySelectedInfo = useMemo(
    () =>
      canApplyLiveTodayOverride
        ? {
            ...selectedDayInfo,
            panjika: liveNowPanjika,
            tithiNumber: liveNowPanjika.tithi.number,
            isShukla: activeDayIsShukla,
            // isEkadashi / isPurnima / isAmavasya stay those of the day: the fast does not end (or begin)
            // when the tithi changes in the afternoon.
          }
        : selectedDayInfo,
    [selectedDayInfo, canApplyLiveTodayOverride, liveNowPanjika, activeDayIsShukla]
  );

  const liveClockParam = isSelectedToday ? liveIstClockMinutes : -1;

  const liveChoghadiya = useMemo(() => {
    const srMin = parseAmPmClockTime(selectedDayInfo.panjika.sunrise)?.total ?? 360;
    const ssMin = parseAmPmClockTime(selectedDayInfo.panjika.sunset)?.total ?? 1080;
    return calculateChoghadiya(srMin, ssMin, selectedDayInfo.weekdayIdx, liveClockParam);
  }, [selectedDayInfo.panjika.sunrise, selectedDayInfo.panjika.sunset, selectedDayInfo.weekdayIdx, liveClockParam]);

  const liveHoras = useMemo(() => {
    const srMin = parseAmPmClockTime(selectedDayInfo.panjika.sunrise)?.total ?? 360;
    const ssMin = parseAmPmClockTime(selectedDayInfo.panjika.sunset)?.total ?? 1080;
    return calculatePlanetaryHoras(srMin, ssMin, selectedDayInfo.weekdayIdx, liveClockParam);
  }, [selectedDayInfo.panjika.sunrise, selectedDayInfo.panjika.sunset, selectedDayInfo.weekdayIdx, liveClockParam]);

  const liveLagnas = useMemo(() => {
    const srMin = parseAmPmClockTime(selectedDayInfo.panjika.sunrise)?.total ?? 360;
    return calculateDailyLagnas(selectedDayInfo.date, selectedCity.lat, selectedCity.lon, srMin, liveClockParam);
  }, [selectedDayInfo.date, selectedCity.lat, selectedCity.lon, selectedDayInfo.panjika.sunrise, liveClockParam]);

  const liveCurrentLagna = useMemo(
    () => (isSelectedToday ? liveLagnas.find((l) => l.isCurrent) : undefined),
    [isSelectedToday, liveLagnas]
  );

  const liveNavagrahaSputa = useMemo(() => {
    if (!isSelectedToday) return selectedDayInfo.navagrahaSputa;
    return calculateNavagrahaSputa(liveNow);
  }, [isSelectedToday, liveNow, selectedDayInfo.navagrahaSputa]);

  useEffect(() => {
    setSelectedChoghadiyaSlotIdx(null);
  }, [selectedDay, currentMonth, currentYear, choghadiyaViewPeriod]);

  // Auto-align Day vs Night Choghadiya to live sunset/sunrise of the selected city when viewing Today
  const isDayChoghadiyaLiveNow = isSelectedToday && liveChoghadiya.dayChoghadiya.some((s) => s.isCurrent);
  const isNightChoghadiyaLiveNow = isSelectedToday && liveChoghadiya.nightChoghadiya.some((s) => s.isCurrent);

  useEffect(() => {
    if (choghadiyaUserPickedRef.current) return;
    if (isNightChoghadiyaLiveNow && choghadiyaViewPeriod === 'day') {
      setChoghadiyaViewPeriod('night');
    } else if (isDayChoghadiyaLiveNow && choghadiyaViewPeriod === 'night') {
      setChoghadiyaViewPeriod('day');
    }
  }, [isDayChoghadiyaLiveNow, isNightChoghadiyaLiveNow, choghadiyaViewPeriod]);

  // Upcoming Festivals of the Month for the Countdown Carousel
  const upcomingMonthFestivals = useMemo(() => {
    const list: Array<{
      dayOfMonth: number;
      festival: DynamicOdiaDayInfo['festivals'][0];
      date: Date;
      dayInfo: DynamicOdiaDayInfo;
      daysDiff: number;
    }> = [];

    const todayMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate());

    for (const day of monthDays) {
      for (const fest of day.festivals) {
        const targetDate = new Date(currentYear, currentMonth, day.dayOfMonth);
        const diffTime = targetDate.getTime() - todayMidnight.getTime();
        const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
        list.push({
          dayOfMonth: day.dayOfMonth,
          festival: fest,
          date: targetDate,
          dayInfo: day,
          daysDiff: diffDays
        });
      }
    }
    return list.sort((a, b) => a.dayOfMonth - b.dayOfMonth);
  }, [monthDays, currentYear, currentMonth, today]);

  // Horizontal scroll ref & state for Month Festivals Quick Carousel
  const festivalCarouselRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState<boolean>(false);
  const [canScrollRight, setCanScrollRight] = useState<boolean>(true);
  const isDraggingFestivals = useRef<boolean>(false);
  const dragStartX = useRef<number>(0);
  const dragScrollLeft = useRef<number>(0);

  // Category filter toolbar & view-mode subtabs refs
  const filterPillsRef = useRef<HTMLDivElement>(null);
  const viewModeTabsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isPanjikaCompareOpen || typeof window === 'undefined') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsPanjikaCompareOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isPanjikaCompareOpen]);

  const handleMobileSectionSelect = (section: CalendarMobileSectionId) => {
    setMobileHubSection(section);
    setMobileAllMode(false);
    if (section === 'day' && !['panchanga', 'choghadiya', 'lagna', 'sankalpa'].includes(inspectorTab)) {
      setInspectorTab('panchanga');
    } else if (section === 'guidance' && !['ghata', 'astrology', 'navagraha'].includes(inspectorTab)) {
      setInspectorTab('navagraha');
    }
    if (typeof window !== 'undefined' && mobileHubAnchorRef.current) {
      requestAnimationFrame(() => {
        mobileHubAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  };

  const handleSelectCalendarDay = (day: number) => {
    setSelectedDay(day);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      requestAnimationFrame(() => {
        const summaryEl = document.getElementById('mobile-quick-day-summary');
        if (summaryEl) {
          const rect = summaryEl.getBoundingClientRect();
          if (rect.top > window.innerHeight - 120 || rect.bottom < 80) {
            summaryEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }
      });
    }
  };

  const checkCarouselScroll = () => {
    const el = festivalCarouselRef.current;
    if (el) {
      setCanScrollLeft(el.scrollLeft > 5);
      setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 5);
    }
  };

  const scrollCarousel = (direction: 'left' | 'right') => {
    const el = festivalCarouselRef.current;
    if (el) {
      const scrollAmount = direction === 'left' ? -280 : 280;
      el.scrollBy({ left: scrollAmount, behavior: 'smooth' });
      setTimeout(checkCarouselScroll, 350);
    }
  };

  useEffect(() => {
    const el = festivalCarouselRef.current;
    if (!el) return;
    // Auto-scroll carousel to the first Today/Upcoming festival, or to the latest festivals if current month's festivals have passed
    const firstUpcomingIdx = upcomingMonthFestivals.findIndex((item) => item.daysDiff >= 0);
    const isViewingCurrentMonth =
      currentYear === today.getFullYear() && currentMonth === today.getMonth();
    const rafId = requestAnimationFrame(() => {
      if (firstUpcomingIdx > 0) {
        const targetCard = el.querySelector(`[data-fest-idx="${firstUpcomingIdx}"]`) as HTMLElement | null;
        if (targetCard) {
          el.scrollLeft = Math.max(0, targetCard.offsetLeft - 8);
        }
      } else if (firstUpcomingIdx === -1 && isViewingCurrentMonth && upcomingMonthFestivals.length > 0) {
        el.scrollLeft = Math.max(0, el.scrollWidth - el.clientWidth);
      } else {
        el.scrollLeft = 0;
      }
      checkCarouselScroll();
    });
    const handleScroll = () => checkCarouselScroll();
    el.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll);
    return () => {
      cancelAnimationFrame(rafId);
      el.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, [upcomingMonthFestivals, currentMonth, currentYear, today]);

  const handleCarouselMouseDown = (e: React.MouseEvent) => {
    const el = festivalCarouselRef.current;
    if (!el) return;
    isDraggingFestivals.current = true;
    dragStartX.current = e.pageX - el.offsetLeft;
    dragScrollLeft.current = el.scrollLeft;
  };

  const handleCarouselMouseMove = (e: React.MouseEvent) => {
    if (!isDraggingFestivals.current) return;
    const el = festivalCarouselRef.current;
    if (!el) return;
    e.preventDefault();
    const x = e.pageX - el.offsetLeft;
    const walk = (x - dragStartX.current) * 1.5;
    el.scrollLeft = dragScrollLeft.current - walk;
    checkCarouselScroll();
  };

  const handleCarouselMouseUp = () => {
    isDraggingFestivals.current = false;
  };

  const handleCarouselWheel = (e: React.WheelEvent) => {
    const el = festivalCarouselRef.current;
    if (!el) return;
    if (e.deltaY !== 0) {
      e.currentTarget.scrollLeft += e.deltaY;
      checkCarouselScroll();
    }
  };

  // Centralized Location + Auto-Recommended State Panchang Pairing
  const applySelectedLocation = (
    nextLoc: OdishaCityLocation,
    customToast?: string,
    durationMs = 3400,
    preferredEdition?: OdiaPanjikaEdition
  ) => {
    const prevState = inferStateFromLocation(selectedCity);
    const nextState = inferStateFromLocation(nextLoc);
    setSelectedCity(nextLoc);
    saveUserLocation(nextLoc);
    prevSyncedStateRef.current = nextState;

    let activeEd = preferredEdition || selectedPanjika;
    if (preferredEdition) {
      setSelectedPanjika(preferredEdition);
      saveSelectedPanjikaEdition(preferredEdition.id);
    } else if (nextState !== prevState || (nextState !== 'Odisha' && !isPanIndiaPanchangId(selectedPanjika.id))) {
      const recId = getRecommendedPanjikaForState(nextState);
      const recEd = ALL_PANCHANG_EDITIONS.find(p => p.id === recId);
      if (recEd && recEd.id !== selectedPanjika.id) {
        activeEd = recEd;
        setSelectedPanjika(recEd);
        saveSelectedPanjikaEdition(recEd.id);
      }
    }
    if (nextState !== 'Odisha') {
      if (gridFilter === 'besha') setGridFilter('all');
      if (festivalFilterType === 'jagannath') setFestivalFilterType('all');
      if (viewMode === 'srimandir') setViewMode('month');
      if (selectedStotraId === 'ashtakam') setSelectedStotraId('ganesha_vishnu');
    }

    if (customToast) {
      showCalendarToast(customToast, durationMs);
      return;
    }

    const stLabel = getStateTrilingualName(nextState);
    const edTitle = activeEd[language === 'or' ? 'nameOr' : language === 'hi' ? 'nameHi' : 'nameEn'];
    showCalendarToast(
      language === 'or'
        ? `📍 ${formatCityWithState(nextLoc.nameOr, stLabel.or)} • ${edTitle}`
        : language === 'hi'
        ? `📍 ${formatCityWithState(nextLoc.nameHi, stLabel.hi)} • ${edTitle}`
        : `📍 ${formatCityWithState(nextLoc.nameEn, stLabel.en)} • ${edTitle}`,
      durationMs
    );
  };

  // Mobile GPS Live Location Detection Handler
  const handleDetectGPS = async () => {
    setIsLocatingGPS(true);
    try {
      const result = await requestMobileGPSLocation();
      // GPS off / refused: keep the current place and say why (never a silent switch).
      if (result.success) applySelectedLocation(result.location, result.message[language], 4500);
      else showCalendarToast(result.message[language], 5000);
    } catch {
      showCalendarToast(
        language === 'or'
          ? 'GPS ସ୍ଥାନ ସନ୍ଧାନ ବିଫଳ ହେଲା'
          : language === 'hi'
          ? 'GPS स्थान पहचान विफल रही'
          : 'GPS detection failed',
        3000
      );
    } finally {
      setIsLocatingGPS(false);
    }
  };

  // Dynamic Vedic Sankalpa Text Generation
  const currentSankalpa = useMemo(() => {
    return generateVedicSankalpa(
      selectedDayInfo,
      selectedCity,
      sankalpaDevoteeName.trim() || (language === 'or' ? 'ଭକ୍ତ' : language === 'hi' ? 'भक्त' : 'Devotee'),
      sankalpaGotra.trim() || (language === 'or' ? 'କାଶ୍ୟପ' : language === 'hi' ? 'कश्यप' : 'Kashyapa'),
      sankalpaPurpose.trim() || 'daily_puja',
      isSelectedToday
    );
  }, [selectedDayInfo, selectedCity, sankalpaDevoteeName, sankalpaGotra, sankalpaPurpose, language, isSelectedToday]);

  // Audio Recitation Toggle
  const toggleSankalpaAudio = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      showCalendarToast(
        language === 'or'
          ? 'ଆପଣଙ୍କ ବ୍ରାଉଜରରେ Speech ସୁବିଧା ଉପଲବ୍ଧ ନାହିଁ'
          : language === 'hi'
          ? 'आपके ब्राउज़र में ऑडियो स्पीच उपलब्ध नहीं है'
          : 'Audio speech not supported',
        3000
      );
      return;
    }
    if (isPlayingSankalpaAudio) {
      window.speechSynthesis.cancel();
      setIsPlayingSankalpaAudio(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.85;
    utterance.pitch = 1.0;
    utterance.lang = language === 'or' ? 'or-IN' : language === 'hi' ? 'hi-IN' : 'en-IN';
    utterance.onend = () => setIsPlayingSankalpaAudio(false);
    utterance.onerror = () => setIsPlayingSankalpaAudio(false);
    window.speechSynthesis.speak(utterance);
    setIsPlayingSankalpaAudio(true);
  };

  // Cancel audio speech when changing days or views
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [selectedDay, currentMonth, currentYear, inspectorTab]);

  // Matching check for Grid Filter & Search
  const isDayMatchingFilter = (dayInfo: DynamicOdiaDayInfo): boolean => {
    if (gridSearchQuery.trim()) {
      const q = gridSearchQuery.trim().toLowerCase();
      const matchFest = dayInfo.festivals.some(f =>
        f.nameOr.toLowerCase().includes(q) ||
        f.nameHi.toLowerCase().includes(q) ||
        f.nameEn.toLowerCase().includes(q) ||
        f.descriptionOr.toLowerCase().includes(q) ||
        (f.descriptionHi || '').toLowerCase().includes(q) ||
        (f.descriptionEn || '').toLowerCase().includes(q)
      );
      const matchTithi = tTithiFromKey(dayInfo.panjika.tithi.nameKey).toLowerCase().includes(q);
      const matchNak = tNakshatra(dayInfo.panjika.nakshatra.nameKey).toLowerCase().includes(q);
      const matchVaara = tVaara(dayInfo.panjika.vaara).toLowerCase().includes(q);
      const matchBesha = isOdishaState && dayInfo.jagannathBesha && (
        dayInfo.jagannathBesha.or.toLowerCase().includes(q) ||
        (dayInfo.jagannathBesha.hi || '').toLowerCase().includes(q) ||
        dayInfo.jagannathBesha.en.toLowerCase().includes(q)
      );
      if (!matchFest && !matchTithi && !matchNak && !matchVaara && !matchBesha) return false;
    }

    if (gridFilter === 'all') return true;
    if (gridFilter === 'ekadashi') return dayInfo.isEkadashi;
    if (gridFilter === 'purnima_amavasya') return dayInfo.isPurnima || dayInfo.isAmavasya;
    if (gridFilter === 'sankranti') return dayInfo.isSankranti;
    if (gridFilter === 'besha') return isOdishaState && !!dayInfo.jagannathBesha;
    if (gridFilter === 'muhurta') {
      return monthMuhurtas.some(m => m.date.getDate() === dayInfo.dayOfMonth);
    }
    if (gridFilter === 'holiday') {
      return dayInfo.festivals.some(f => f.isGovernmentHoliday);
    }
    if (gridFilter === 'bank') {
      return dayInfo.isSecondOrFourthSaturday || dayInfo.festivals.some(f => f.isGovernmentHoliday);
    }
    return true;
  };

  const matchingDaysCount = useMemo(() => {
    return monthDays.filter(d => isDayMatchingFilter(d)).length;
  }, [monthDays, gridFilter, gridSearchQuery, language, monthMuhurtas, isOdishaState]);

  // 1-Click Google Calendar Sync
  const handleGoogleCalendarSync = (info: DynamicOdiaDayInfo) => {
    const d = info.date;
    const y = d.getFullYear();
    const m = (d.getMonth() + 1).toString().padStart(2, '0');
    const day = d.getDate().toString().padStart(2, '0');
    const dateFormatted = `${y}${m}${day}`;
    
    const nextDay = new Date(info.date);
    nextDay.setDate(nextDay.getDate() + 1);
    const endDateFormatted = `${nextDay.getFullYear()}${String(nextDay.getMonth() + 1).padStart(2, '0')}${String(nextDay.getDate()).padStart(2, '0')}`;
    
    const fest = info.festivals[0];
    const locLabel = selectedCity[language === 'or' ? 'nameOr' : language === 'hi' ? 'nameHi' : 'nameEn'];
    const panjTitle = selectedPanjika[language === 'or' ? 'nameOr' : language === 'hi' ? 'nameHi' : 'nameEn'];
    const foodLabel = getTithiFoodRestrictionI18n(info.tithiNumber)[language];
    const title = fest
      ? `${fest[language === 'or' ? 'nameOr' : language === 'hi' ? 'nameHi' : 'nameEn']} - ${panjTitle} ${formatNumber(currentYear)}`
      : `${tTithiFromKey(info.panjika.tithi.nameKey)} - ${panjTitle}`;
    const details =
      language === 'or'
        ? (isOdishaState
            ? `ସୌର ଦିବସ: ${formatNumber(info.odiaSolarDay)} ${info.odiaSolarMonth.nameOr}\n`
            : `ଚାନ୍ଦ୍ର ମାସ: ${info.lunarMonthName.or}\n`) +
          `ତିଥି: ${tTithiFromKey(info.panjika.tithi.nameKey)} (${info.tithiTiming?.durationStrOr || ''})\n` +
          `ନକ୍ଷତ୍ର: ${tNakshatra(info.panjika.nakshatra.nameKey)}\n` +
          `ଶୁଭ ଅଭିଜିତ୍: ${formatTimeRange(info.panjika.muhurtas.abhijit.start, info.panjika.muhurtas.abhijit.end)}\n` +
          `ନିଷେଧ: ${foodLabel}\n` +
          `ପାଞ୍ଜିକା: ${panjTitle} (${activePanjikaMeta.authority})`
        : language === 'hi'
        ? `चंद्र मास / तिथि: ${info.lunarMonthName.hi} • ${tTithiFromKey(info.panjika.tithi.nameKey)}\n` +
          `नक्षत्र: ${tNakshatra(info.panjika.nakshatra.nameKey)}\n` +
          `अभिजित मुहूर्त: ${formatTimeRange(info.panjika.muhurtas.abhijit.start, info.panjika.muhurtas.abhijit.end)}\n` +
          `निषेध: ${foodLabel}\n` +
          `पंचांग: ${panjTitle} (${activePanjikaMeta.authority})`
        : `Lunar Month & Tithi: ${info.lunarMonthName.en} • ${tTithiFromKey(info.panjika.tithi.nameKey)}\n` +
          `Nakshatra: ${tNakshatra(info.panjika.nakshatra.nameKey)}\n` +
          `Abhijit Muhurta: ${formatTimeRange(info.panjika.muhurtas.abhijit.start, info.panjika.muhurtas.abhijit.end)}\n` +
          `Diet Guide: ${foodLabel}\n` +
          `Panchang: ${panjTitle} (${activePanjikaMeta.authority})`;
    const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${dateFormatted}/${endDateFormatted}&details=${encodeURIComponent(details)}&location=${encodeURIComponent(locLabel)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  // 1-Click WhatsApp Share
  const handleWhatsAppShare = (info: DynamicOdiaDayInfo) => {
    const abhijitRange = formatTimeRange(info.panjika.muhurtas.abhijit.start, info.panjika.muhurtas.abhijit.end);
    const dateFormatted = `${formatNumber(info.dayOfMonth)} ${GREGORIAN_MONTH_NAMES[language][info.gregorianMonth]} ${formatNumber(info.gregorianYear)}`;
    const solarDayFormatted = `${formatNumber(info.odiaSolarDay)} ${info.odiaSolarMonth[language === 'or' ? 'nameOr' : language === 'hi' ? 'nameHi' : 'nameEn']}`;
    const foodLabel = getTithiFoodRestrictionI18n(info.tithiNumber)[language];
    const festText = info.festivals.length > 0
      ? info.festivals[0][language === 'or' ? 'nameOr' : language === 'hi' ? 'nameHi' : 'nameEn']
      : '';

    const text = language === 'or'
      ? `🌟 ଦିବ୍ୟଜ୍ୟୋତି ବୈଦିକ କ୍ୟାଲେଣ୍ଡର ${formatNumber(currentYear)} (${selectedPanjika.nameOr}) 🌟\n` +
        `📅 ତାରିଖ: ${dateFormatted} (${tVaara(info.panjika.vaara)})\n` +
        (isOdishaState
          ? `🕉️ ସୌର/ଚାନ୍ଦ୍ର: ${solarDayFormatted} • ${info.lunarMonthName.or}\n`
          : `🕉️ ଚାନ୍ଦ୍ର ମାସ: ${info.lunarMonthName.or}\n`) +
        `🌙 ତିଥି: ${tTithiFromKey(info.panjika.tithi.nameKey)} ${info.tithiTiming?.durationStrOr ? `(${info.tithiTiming.durationStrOr})` : ''}\n` +
        `⭐ ନକ୍ଷତ୍ର: ${tNakshatra(info.panjika.nakshatra.nameKey)} ${info.nakshatraTiming?.durationStrOr ? `(${info.nakshatraTiming.durationStrOr})` : ''}\n` +
        `☀️ ସୂର୍ଯ୍ୟୋଦୟ: ${formatTime(info.panjika.sunrise)} | ସୂର୍ଯ୍ୟାସ୍ତ: ${formatTime(info.panjika.sunset)}\n` +
        `✨ ଶୁଭ ଅଭିଜିତ୍: ${abhijitRange}\n` +
        `🧭 ଦିଗଶୂଳ: ${info.digashula?.directionOr || 'କିଛି ନାହିଁ'} (${info.digashula?.remedyOr || ''})\n` +
        `🚫 ଖାଦ୍ୟ ନିଷେଧ: ${foodLabel}\n` +
        (festText ? `🚩 ପର୍ବ: ${festText}\n` : '') +
        (isOdishaState && info.jagannathBesha ? `👑 ଶ୍ରୀମନ୍ଦିର ବେଶ: ${info.jagannathBesha.or}\n` : '') +
        `📍 ସ୍ଥାନ: ${formatCityWithState(selectedCity.nameOr, selectedStateLabel.or)}`
      : language === 'hi'
      ? `🌟 दिव्यज्योति वैदिक पंचांग ${formatNumber(currentYear)} (${selectedPanjika.nameHi}) 🌟\n` +
        `📅 दिनांक: ${dateFormatted} (${tVaara(info.panjika.vaara)})\n` +
        (isOdishaState
          ? `🕉️ सौर/चंद्र मास: ${solarDayFormatted} • ${info.lunarMonthName.hi}\n`
          : `🕉️ चंद्र मास: ${info.lunarMonthName.hi}\n`) +
        `🌙 तिथि: ${tTithiFromKey(info.panjika.tithi.nameKey)}\n` +
        `⭐ नक्षत्र: ${tNakshatra(info.panjika.nakshatra.nameKey)}\n` +
        `☀️ सूर्योदय: ${formatTime(info.panjika.sunrise)} | सूर्यास्त: ${formatTime(info.panjika.sunset)}\n` +
        `✨ अभिजित मुहूर्त: ${abhijitRange}\n` +
        (festText ? `🚩 पर्व: ${festText}\n` : '') +
        `📍 स्थान: ${formatCityWithState(selectedCity.nameHi, selectedStateLabel.hi)}`
      : `🌟 DivyaJyoti Vedic Almanac ${currentYear} (${selectedPanjika.nameEn}) 🌟\n` +
        `📅 Date: ${dateFormatted} (${tVaara(info.panjika.vaara)})\n` +
        (isOdishaState
          ? `🕉️ Solar / Lunar: ${solarDayFormatted} • ${info.lunarMonthName.en}\n`
          : `🕉️ Lunar Month: ${info.lunarMonthName.en}\n`) +
        `🌙 Tithi: ${tTithiFromKey(info.panjika.tithi.nameKey)}\n` +
        `⭐ Nakshatra: ${tNakshatra(info.panjika.nakshatra.nameKey)}\n` +
        `☀️ Sunrise: ${formatTime(info.panjika.sunrise)} | Sunset: ${formatTime(info.panjika.sunset)}\n` +
        `✨ Abhijit: ${abhijitRange}\n` +
        (festText ? `🚩 Festival: ${festText}\n` : '') +
        `📍 Location: ${formatCityWithState(selectedCity.nameEn, selectedStateLabel.en)}`;

    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };


  // Current primary Odia Solar month & Gregorian-month transition span (e.g. Kartika - Margashira in November)
  const primaryOdiaSolarMonth = monthDays[Math.floor(monthDays.length / 2)]?.odiaSolarMonth || ODIA_SOLAR_MONTHS[0];
  const heroSolarSpanInfo = useMemo(() => {
    const first = monthDays[0]?.odiaSolarMonth || primaryOdiaSolarMonth;
    const last = monthDays[monthDays.length - 1]?.odiaSolarMonth || primaryOdiaSolarMonth;
    const isSpan = first.id !== last.id;
    const selectedMatchesMonth =
      selectedDayInfo.gregorianYear === currentYear &&
      selectedDayInfo.gregorianMonth === currentMonth;
    const activeSolar = selectedMatchesMonth ? selectedDayInfo.odiaSolarMonth : last;
    return {
      isSpan,
      first,
      last,
      activeSolar,
      spanOr: isSpan ? `${first.nameOr} – ${last.nameOr}` : first.nameOr,
      spanHi: isSpan ? `${first.nameHi} – ${last.nameHi}` : first.nameHi,
      spanEn: isSpan ? `${first.nameEn} – ${last.nameEn}` : first.nameEn,
    };
  }, [monthDays, primaryOdiaSolarMonth, selectedDayInfo, currentYear, currentMonth]);

  // Month Navigation (clamped cleanly to supported perpetual span 1900–2150)
  const minCalendarYear = PANJIKA_MIN_YEAR;
  const maxCalendarYear = PANJIKA_MIN_YEAR + PANJIKA_YEAR_COUNT - 1;
  const prevMonth = () => {
    if (currentMonth === 0) {
      if (currentYear <= minCalendarYear) return;
      setCurrentMonth(11);
      setCurrentYear(currentYear - 1);
    } else {
      setCurrentMonth(currentMonth - 1);
    }
  };

  const nextMonth = () => {
    if (currentMonth === 11) {
      if (currentYear >= maxCalendarYear) return;
      setCurrentMonth(0);
      setCurrentYear(currentYear + 1);
    } else {
      setCurrentMonth(currentMonth + 1);
    }
  };

  const jumpToToday = () => {
    const istNow = getIstCivilDateParts(new Date());
    const wasOnCalendarView = viewMode === 'month' || viewMode === 'week' || viewMode === 'daily';
    const isAlreadyToday =
      wasOnCalendarView &&
      currentYear === istNow.year &&
      currentMonth === istNow.month &&
      selectedDay === istNow.day;

    setCurrentYear(istNow.year);
    setCurrentMonth(istNow.month);
    setSelectedDay(istNow.day);
    if (!wasOnCalendarView) {
      setViewMode('month');
    }

    const dayName = `${formatNumber(istNow.day)} ${GREGORIAN_MONTH_NAMES[language][istNow.month]}`;
    showCalendarToast(
      isAlreadyToday
        ? (language === 'or' ? `ଆପଣ ବର୍ତ୍ତମାନ ଆଜିର ତାରିଖରେ ହିଁ ଅଛନ୍ତି (${dayName})` : language === 'hi' ? `आप आज की तारीख पर ही हैं (${dayName})` : `Already on today (${dayName})`)
        : (language === 'or' ? `ଆଜିର ତାରିଖକୁ ଫେରିଲେ (${dayName})` : language === 'hi' ? `आज की तारीख पर लौटे (${dayName})` : `Jumped to today (${dayName})`),
      2800
    );
  };

  // Touch Swipe handlers for mobile calendar (respects horizontal strip scrollers and vertical scrolling)
  const handleTouchStart = (e: React.TouchEvent) => {
    const targetEl = e.target as HTMLElement | null;
    // A sideways swipe changes the month only on the calendar itself: never inside the tools
    // (Status Studio has its own sideways rows) or in a sheet that React bubbles up from a portal.
    if (
      !e.currentTarget.contains(targetEl) ||
      targetEl?.closest?.('[data-horizontal-scroll="true"], [data-no-month-swipe="true"], input, select, textarea')
    ) {
      touchIgnoreSwipe.current = true;
      return;
    }
    touchIgnoreSwipe.current = false;
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchIgnoreSwipe.current) {
      touchIgnoreSwipe.current = false;
      return;
    }
    const touchEndX = e.changedTouches[0].clientX;
    const touchEndY = e.changedTouches[0].clientY;
    const diffX = touchEndX - touchStartX.current;
    const diffY = touchEndY - touchStartY.current;
    if (Math.abs(diffX) <= 65 || Math.abs(diffX) <= Math.abs(diffY) * 1.5) return;
    if (diffX > 65) {
      prevMonth();
    } else if (diffX < -65) {
      nextMonth();
    }
  };

  // All festivals in the current year — computed LAZILY only when Festivals tab is active (eliminates 365-day freeze on mount!)
  const allYearFestivals = useMemo(() => {
    if (viewMode !== 'festivals') return [];
    const map = new Map<string, { festival: DynamicOdiaDayInfo['festivals'][0]; date: Date; odiaInfo: DynamicOdiaDayInfo }>();
    for (let m = 0; m < 12; m++) {
      const daysCount = new Date(currentYear, m + 1, 0).getDate();
      for (let d = 1; d <= daysCount; d++) {
        const dt = new Date(currentYear, m, d);
        const info = calculateOdiaCalendarDay(dt, selectedCity.lat, selectedCity.lon, selectedPanjika.id, selectedStateEn);
        for (const fest of info.festivals) {
          const key = `${fest.id}_${fest.nameEn}_${dt.getMonth()}_${dt.getDate()}`;
          if (!map.has(key)) {
            map.set(key, { festival: fest, date: dt, odiaInfo: info });
          }
        }
      }
    }
    return Array.from(map.values()).sort((a, b) => a.date.getTime() - b.date.getTime());
  }, [viewMode, currentYear, selectedCity, selectedPanjika, selectedStateEn]);

  // Filtered festivals for search & category pills
  const filteredYearFestivals = useMemo(() => {
    return allYearFestivals.filter(item => {
      const q = festivalSearchQuery.trim().toLowerCase();
      const matchesSearch = !q ||
        item.festival.nameOr.toLowerCase().includes(q) ||
        item.festival.nameHi.toLowerCase().includes(q) ||
        item.festival.nameEn.toLowerCase().includes(q) ||
        item.festival.descriptionOr.toLowerCase().includes(q) ||
        (item.festival.descriptionHi || '').toLowerCase().includes(q) ||
        item.festival.descriptionEn.toLowerCase().includes(q);

      if (!matchesSearch) return false;

      if (festivalFilterType === 'all') return true;
      if (festivalFilterType === 'major') return item.festival.type === 'major';
      if (festivalFilterType === 'ekadashi') return item.odiaInfo.isEkadashi;
      if (festivalFilterType === 'sankranti') return item.festival.type === 'sankranti' || item.odiaInfo.isSankranti;
      if (festivalFilterType === 'jagannath') return item.festival.nameOr.includes('ରଥ') || item.festival.nameOr.includes('ବେଶ') || item.odiaInfo.jagannathBesha;
      if (festivalFilterType === 'holiday') return !!item.festival.isGovernmentHoliday;

      return true;
    });
  }, [allYearFestivals, festivalSearchQuery, festivalFilterType]);

  // Add Calendar Event: Android WebView & mobile route cleanly to Google Calendar deep link; desktop downloads .ics
  const downloadIcsEvent = (eventName: string, date: Date, description: string) => {
    const y = date.getFullYear();
    const m = (date.getMonth() + 1).toString().padStart(2, '0');
    const d = date.getDate().toString().padStart(2, '0');
    const dateStr = `${y}${m}${d}`;

    const nextDay = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
    const endStr = `${nextDay.getFullYear()}${String(nextDay.getMonth() + 1).padStart(2, '0')}${String(nextDay.getDate()).padStart(2, '0')}`;

    const win = typeof window !== 'undefined' ? (window as unknown as { AndroidShareBridge?: unknown; AndroidPrintBridge?: unknown }) : null;
    const isNativeWebViewOrMobile =
      Boolean(win?.AndroidShareBridge || win?.AndroidPrintBridge) ||
      (typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent));

    if (isNativeWebViewOrMobile && typeof window !== 'undefined') {
      const locLabel = selectedCity[language === 'or' ? 'nameOr' : language === 'hi' ? 'nameHi' : 'nameEn'];
      const gcalUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(eventName)}&dates=${dateStr}/${endStr}&details=${encodeURIComponent(description)}&location=${encodeURIComponent(locLabel)}`;
      window.open(gcalUrl, '_blank', 'noopener,noreferrer');
      showCalendarToast(
        language === 'or'
          ? 'Google Calendar ରେ ଇଭେଣ୍ଟ ଖୋଲାଗଲା!'
          : language === 'hi'
          ? 'Google Calendar में इवेंट खोला गया!'
          : 'Opened event in Google Calendar!',
        2600
      );
      return;
    }

    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      `PRODID:-//DivyaJyoti Vedic Panchang//Indian Calendar ${currentYear}//EN`,
      'BEGIN:VEVENT',
      `UID:event-${Date.now()}@divyajyoti.panjika`,
      `DTSTAMP:${dateStr}T000000Z`,
      `DTSTART;VALUE=DATE:${dateStr}`,
      `DTEND;VALUE=DATE:${endStr}`,
      `SUMMARY:${eventName}`,
      `DESCRIPTION:${description.replace(/\n/g, '\\n')}`,
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const objUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objUrl;
    link.setAttribute('download', `${eventName.replace(/\s+/g, '_')}_${dateStr}.ics`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => window.URL.revokeObjectURL(objUrl), 5000);
  };

  const WEEKDAY_NAMES = {
    en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    hi: ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'],
    or: ['ରବି', 'ସୋମ', 'ମଙ୍ଗଳ', 'ବୁଧ', 'ଗୁରୁ', 'ଶୁକ୍ର', 'ଶନି']
  };

  // Smart Odia Time Range Formatter (Eliminating repetitive AM/PM and ensuring pure Odia)
  const getOdiaDayPeriodLabel = (h: number): string => {
    if (h >= 4 && h < 8) return 'ପ୍ରାତଃ';
    if (h >= 8 && h < 12) return 'ପୂର୍ବାହ୍ନ';
    if (h >= 12 && h < 16) return 'ଦିବା';
    if (h >= 16 && h < 19) return 'ଅପରାହ୍ନ';
    if (h >= 19 && h < 23) return 'ସନ୍ଧ୍ୟା/ରାତ୍ର';
    return 'ନିଶୀଥ';
  };

  const formatTimeRange = (startStr: string, endStr: string): string => {
    if (!startStr || !endStr) return '';
    if (language === 'or') {
      const p1 = parseAmPmClockTime(startStr);
      const p2 = parseAmPmClockTime(endStr);
      if (!p1 || !p2) return `${formatTime(startStr)} – ${formatTime(endStr)}`;
      const period1 = getOdiaDayPeriodLabel(p1.h);
      const period2 = getOdiaDayPeriodLabel(p2.h);

      const d1H = p1.h % 12 === 0 ? 12 : p1.h % 12;
      const d2H = p2.h % 12 === 0 ? 12 : p2.h % 12;
      const s1 = `${formatNumber(d1H.toString().padStart(2, '0'))}:${formatNumber(p1.m.toString().padStart(2, '0'))}`;
      const s2 = `${formatNumber(d2H.toString().padStart(2, '0'))}:${formatNumber(p2.m.toString().padStart(2, '0'))}`;
      if (period1 !== period2) {
        return `${period1} ${s1} ରୁ ${period2} ${s2}`;
      }
      return `${period1} ${s1} ରୁ ${s2}`;
    }
    return `${formatTime(startStr)} – ${formatTime(endStr)}`;
  };


  // Check if a time range is currently active in IST (e.g. Abhijit Muhurta, Rahu Kaal)
  const isTimeActiveNow = (startStr: string, endStr: string, isTodayDay: boolean): boolean => {
    if (!isTodayDay || !startStr || !endStr) return false;
    const startParsed = parseAmPmClockTime(startStr);
    const endParsed = parseAmPmClockTime(endStr);
    if (!startParsed || !endParsed) return false;
    const curM = liveIstClockMinutes;
    const startM = startParsed.total;
    const endM = endParsed.total;
    if (endM >= startM) {
      return curM >= startM && curM <= endM;
    }
    return curM >= startM || curM <= endM;
  };

  // Moon Phase Icon helper
  const getMoonIcon = (tithiNum: number, isPurnima: boolean, isAmavasya: boolean) => {
    if (isPurnima) return '🌕';
    if (isAmavasya) return '🌑';
    if (tithiNum === 8) return '🌓';
    if (tithiNum === 23) return '🌗';
    if (tithiNum < 8) return '🌒';
    if (tithiNum < 15) return '🌔';
    if (tithiNum < 23) return '🌖';
    return '🌘';
  };

  return (
    <>
      {/* 1. Dedicated Authentic Odia Wall Calendar Sheet for Printing (when preview modal is not active) */}
      {!isPrintPreviewOpen && (
        <OdiaPrintableWallCalendar
          currentYear={currentYear}
          currentMonth={currentMonth}
          selectedCity={selectedCity}
          selectedPanjika={selectedPanjika}
          monthDays={monthDays}
          monthMuhurtas={monthMuhurtas}
          primaryOdiaSolarMonth={primaryOdiaSolarMonth}
          language={language}
          orientation="auto"
          onSelectLocation={(loc) => applySelectedLocation(loc)}
        />
      )}

      {/* 2. On-screen Print Preview Modal */}
      {isPrintPreviewOpen && (
        <OdiaPrintableWallCalendar
          currentYear={currentYear}
          currentMonth={currentMonth}
          selectedCity={selectedCity}
          selectedPanjika={selectedPanjika}
          monthDays={monthDays}
          monthMuhurtas={monthMuhurtas}
          primaryOdiaSolarMonth={primaryOdiaSolarMonth}
          language={language}
          orientation={printOrientation}
          onOrientationChange={setPrintOrientation}
          isPreviewModal={true}
          onClose={() => setIsPrintPreviewOpen(false)}
          onSelectLocation={(loc) => applySelectedLocation(loc)}
        />
      )}

      {/* 2.5. 6 Panjikas Comparison Matrix Modal */}
      {isPanjikaCompareOpen && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label={
            isOdishaState
              ? language === 'or'
                ? '୬ଟି ପ୍ରାମାଣିକ ପାଞ୍ଜିକା ତୁଳନା ସାରଣୀ'
                : language === 'hi'
                ? '६ प्रामाणिक पंचांग तुलना तालिका'
                : 'Six Classical Panjika Comparison Matrix'
              : language === 'or'
              ? 'ଅଖିଳ ଭାରତୀୟ ପ୍ରାମାଣିକ ପଞ୍ଚାଙ୍ଗ ତୁଳନା ସାରଣୀ'
              : language === 'hi'
              ? 'अखिल भारतीय प्रामाणिक पंचांग तुलना तालिका'
              : 'All-India Classical Panchang Comparison Matrix'
          }
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsPanjikaCompareOpen(false);
          }}
          className="fixed inset-0 z-[99999] bg-black/85 backdrop-blur-xl p-2 sm:p-6 flex items-center justify-center animate-in fade-in duration-200"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-5xl bg-gradient-to-b from-cosmic-950 via-[#0d1b33] to-cosmic-950 border-2 border-cosmic-gold/50 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col"
          >
            {/* Decorative Gold Glows */}
            <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

            {/* Modal Sticky Header */}
            <div className="sticky top-0 z-20 bg-cosmic-950/95 backdrop-blur-md p-3.5 sm:p-5 border-b border-cosmic-gold/30 flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-cosmic-gold/15 border border-cosmic-gold/30 text-[10px] sm:text-xs font-bold text-cosmic-gold mb-1">
                  <Scale className="w-3 h-3 text-amber-400 shrink-0" />
                  <span className="truncate">
                    {isOdishaState
                      ? language === 'or'
                        ? 'ଓଡ଼ିଶାର ୬ଟି ମୁଖ୍ୟ ପ୍ରାମାଣିକ ପାଞ୍ଜିକା ତୁଳନା ସାରଣୀ'
                        : language === 'hi'
                        ? '६ प्रामाणिक पंचांग तुलना तालिका'
                        : 'Six Classical Panjika Comparison Matrix'
                      : language === 'or'
                      ? 'ଅଖିଳ ଭାରତୀୟ ପ୍ରାମାଣିକ ପଞ୍ଚାଙ୍ଗ ତୁଳନା ସାରଣୀ'
                      : language === 'hi'
                      ? 'अखिल भारतीय प्रामाणिक पंचांग तुलना तालिका'
                      : 'All-India Classical Panchang Comparison Matrix'}
                  </span>
                </div>
                <h2 className="text-sm sm:text-xl font-black text-white font-serif truncate">
                  {formatNumber(selectedDayInfo.dayOfMonth)} {GREGORIAN_MONTH_NAMES[language][currentMonth]} {formatNumber(currentYear)} •{' '}
                  {isOdishaState ? (
                    <>
                      {formatNumber(selectedDayInfo.odiaSolarDay)}{' '}
                      {selectedDayInfo.odiaSolarMonth[language === 'or' ? 'nameOr' : language === 'hi' ? 'nameHi' : 'nameEn']}{' '}
                    </>
                  ) : selectedDayInfo.regionalCalendar?.isSolarPrimary ? (
                    <>{selectedDayInfo.regionalCalendar.fullDateLine[language]} </>
                  ) : (
                    <>{selectedDayInfo.lunarMonthName[language]} </>
                  )}
                  ({tVaara(selectedDayInfo.panjika.vaara)})
                </h2>
                <p className="text-[11px] sm:text-xs text-slate-300 mt-0.5 line-clamp-1 sm:line-clamp-none">
                  {isOdishaState
                    ? language === 'or'
                      ? 'କୋହିନୂର, ଖଡ଼ିରତ୍ନ, ରାଧାରମଣ, ଭାଗ୍ୟଜ୍ୟୋତି, ବିରଜା ଓ ଶ୍ରୀମନ୍ଦିର ମୁକ୍ତିମଣ୍ଡପ ଶାସନ ପାଞ୍ଜିକାର ସୂକ୍ଷ୍ମ ତିଥି-ନକ୍ଷତ୍ର ଗଣନା ଓ ଶାସ୍ତ୍ରୀୟ ବିଧି।'
                      : language === 'hi'
                      ? 'कोहिनूर, खड़िरत्न, राधारमण, भाग्यज्योति, बिरजा एवं श्रीमंदिर पंचांगों की सूक्ष्म तिथि-नक्षत्र गणना एवं नियम।'
                      : 'Side-by-side comparison of sunrise, Tithi timings, Nakshatra boundaries, and Vrata rules across six canonical editions.'
                    : language === 'or'
                    ? `${selectedStateLabel.or} ପାଇଁ ପ୍ରାମାଣିକ ଆଞ୍ଚଳିକ ପଞ୍ଚାଙ୍ଗ, ଦୃକ୍ ସିଦ୍ଧାନ୍ତ, କାଶୀ ପୂର୍ଣ୍ଣିମାନ୍ତ ଓ ଅମାନ୍ତ ପଞ୍ଚାଙ୍ଗର ସ୍ଥାନୀୟ ତିଥି-ନକ୍ଷତ୍ର ତୁଳନା।`
                    : language === 'hi'
                    ? `${selectedStateLabel.hi} हेतु प्रामाणिक क्षेत्रीय पंचांग, अखिल भारतीय दृक सिद्धांत, काशी पूर्णिमांत एवं अमांत पंचांग की स्थानीय तुलना।`
                    : `Local-coordinate comparison across native regional Panchang, All-India Drik Siddhanta, Kashi Purnimanta, and West/South Amanta traditions for ${selectedStateLabel.en}.`}
                </p>
                <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-[10px] sm:text-xs font-semibold text-amber-300 mt-1.5 w-fit">
                  <span>👆👇</span>
                  <span>{language === 'or' ? 'ମୋବାଇଲ୍ ସ୍କ୍ରିନ୍‌ରେ ଛୁଇଁ ସ୍କ୍ରୋଲ୍ କରନ୍ତୁ କିମ୍ବା ଡାହାଣ ପଟ ସ୍କ୍ରୋଲ୍ ବାର୍ ବ୍ୟବହାର କରନ୍ତୁ' : language === 'hi' ? 'स्क्रीन को टच करके स्क्रॉल करें या साइड स्क्रोल बार यूज़ करें' : 'Swipe anywhere or use the scrollbar to scroll'}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsPanjikaCompareOpen(false)}
                aria-label={language === 'or' ? 'ବନ୍ଦ କରନ୍ତୁ' : language === 'hi' ? 'बंद करें' : 'Close'}
                className="p-2 sm:p-2.5 rounded-xl sm:rounded-2xl bg-white/10 hover:bg-rose-500/20 text-slate-300 hover:text-rose-300 border border-white/10 hover:border-rose-500/40 transition-all cursor-pointer shadow-lg shrink-0 touch-manipulation active:scale-95"
                title={language === 'or' ? 'ବନ୍ଦ କରନ୍ତୁ' : language === 'hi' ? 'बंद करें' : 'Close'}
              >
                <X className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </div>

            {/* Modal Body: 6 Comparison Cards */}
            <div className="p-3 sm:p-6 space-y-3 sm:space-y-4 overflow-y-auto overscroll-contain mobile-touch-scroll-y touch-pan-y cosmic-visible-scrollbar flex-1">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                {panjikaComparisonList.map((entry) => {
                  const isCurrentlySelected = selectedPanjika.id === entry.edition.id;
                  const edMeta = getPanjikaEditionMetaI18n(entry.edition, language);
                  return (
                    <div
                      key={entry.edition.id}
                      className={`p-4 rounded-2xl border transition-all flex flex-col justify-between ${
                        isCurrentlySelected
                          ? 'bg-gradient-to-b from-amber-500/20 via-cosmic-900 to-cosmic-950 border-amber-400 shadow-xl ring-2 ring-amber-400/40'
                          : 'bg-cosmic-950/75 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="space-y-3">
                        {/* Edition Header */}
                        <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-2.5">
                          <div>
                            <h4 className="font-bold text-sm text-white flex items-center gap-1.5">
                              <span>📜</span>
                              <span>{language === 'or' ? entry.edition.nameOr : language === 'hi' ? entry.edition.nameHi : entry.edition.nameEn}</span>
                            </h4>
                            <span className="text-[10px] text-slate-400 block mt-0.5">
                              {language === 'or' ? entry.edition.foundedOr : edMeta.tradition}
                            </span>
                          </div>
                          {isCurrentlySelected && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 font-black">
                              {language === 'or' ? 'ସକ୍ରିୟ' : language === 'hi' ? 'सक्रिय' : 'Active'}
                            </span>
                          )}
                        </div>

                        {/* Timings Box */}
                        <div className="p-2.5 rounded-xl bg-black/40 border border-white/5 space-y-1.5 text-xs">
                          <div>
                            <span className="text-slate-400 text-[10px] block">
                              {language === 'or' ? 'ତିଥି ସମାପ୍ତି ସମୟ:' : language === 'hi' ? 'तिथि समाप्ति समय:' : 'Tithi End Timing:'}
                            </span>
                            <span className="font-bold text-amber-300 text-[11px] leading-tight block">
                              {language === 'or'
                                ? entry.tithiDurationStrOr || 'ଉଦୟ ତିଥି ମାନ୍ୟ'
                                : language === 'hi'
                                ? entry.tithiDurationStrHi || selectedDayInfo.tithiTiming?.durationStrHi || 'उदया तिथि मान्य'
                                : entry.tithiDurationStrEn || selectedDayInfo.tithiTiming?.durationStrEn || 'Sunrise Udaya Tithi'}
                            </span>
                          </div>
                          <div className="pt-1 border-t border-white/5">
                            <span className="text-slate-400 text-[10px] block">
                              {language === 'or' ? 'ନକ୍ଷତ୍ର ଓ ପାଦ:' : language === 'hi' ? 'नक्षत्र एवं पाद:' : 'Nakshatra & Pada:'}
                            </span>
                            <span className="font-semibold text-cyan-300 text-[11px] block">
                              {language === 'or'
                                ? entry.nakshatraDurationStrOr
                                : language === 'hi'
                                ? entry.nakshatraDurationStrHi || selectedDayInfo.nakshatraTiming?.durationStrHi
                                : entry.nakshatraDurationStrEn || selectedDayInfo.nakshatraTiming?.durationStrEn}
                            </span>
                          </div>
                          <div className="pt-1 border-t border-white/5 flex justify-between text-[10px]">
                            <span className="text-emerald-400">
                              {isOdishaState
                                ? language === 'or'
                                  ? `ଅମୃତ: ${entry.amritaBelaOr}`
                                  : language === 'hi'
                                  ? `अमृत: ${entry.amritaBelaHi || selectedDayInfo.belas.amritaHi || ''}`
                                  : `Amrita: ${entry.amritaBelaEn || selectedDayInfo.belas.amritaEn || ''}`
                                : language === 'or'
                                ? `ଅଭିଜିତ୍: ${selectedDayInfo.advanceMuhurtas?.abhijit?.or || formatTimeRange(selectedDayInfo.panjika.muhurtas.abhijit.start, selectedDayInfo.panjika.muhurtas.abhijit.end)}`
                                : language === 'hi'
                                ? `अभिजित: ${selectedDayInfo.advanceMuhurtas?.abhijit?.hi || formatTimeRange(selectedDayInfo.panjika.muhurtas.abhijit.start, selectedDayInfo.panjika.muhurtas.abhijit.end)}`
                                : `Abhijit: ${selectedDayInfo.advanceMuhurtas?.abhijit?.en || formatTimeRange(selectedDayInfo.panjika.muhurtas.abhijit.start, selectedDayInfo.panjika.muhurtas.abhijit.end)}`}
                            </span>
                            <span className="text-rose-400">
                              {language === 'or'
                                ? `ରାହୁ: ${entry.rahuKaalOr}`
                                : language === 'hi'
                                ? `राहु: ${entry.rahuKaalHi || selectedDayInfo.advanceMuhurtas?.rahuKaal.hi || ''}`
                                : `Rahu: ${entry.rahuKaalEn || selectedDayInfo.advanceMuhurtas?.rahuKaal.en || ''}`}
                            </span>
                          </div>
                        </div>

                        {/* Vrata & Tradition Rules */}
                        <div className="space-y-1 text-xs">
                          <div className="text-[11px] text-slate-200">
                            <span className="text-amber-400 font-bold">
                              {language === 'or' ? 'ଶାସ୍ତ୍ର ବିଧି: ' : language === 'hi' ? 'शास्त्र विधि: ' : 'Methodology: '}
                            </span>
                            <span className="leading-relaxed">
                              {language === 'or'
                                ? entry.vrataRuleOr
                                : language === 'hi'
                                ? entry.vrataRuleHi || entry.edition.descriptionHi
                                : entry.vrataRuleEn || entry.edition.descriptionEn}
                            </span>
                          </div>
                          <div className="text-[11px] text-purple-200 mt-1">
                            <span className="text-purple-400 font-bold">
                              {isOdishaState
                                ? language === 'or'
                                  ? 'ଶ୍ରୀମନ୍ଦିର ନୀତି: '
                                  : language === 'hi'
                                  ? 'परंपरा व अधिकार: '
                                  : 'Tradition & Authority: '
                                : language === 'or'
                                ? 'ପରମ୍ପରା ଓ ମାନଦଣ୍ଡ: '
                                : language === 'hi'
                                ? 'परंपरा व मानदंड: '
                                : 'Tradition & Authority: '}
                            </span>
                            <span>
                              {language === 'or'
                                ? entry.srimandirNitiOr
                                : language === 'hi'
                                ? entry.traditionNoteHi || edMeta.authority
                                : entry.traditionNoteEn || edMeta.authority}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Switch Button */}
                      <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                        <span className="text-[10px] text-slate-400 truncate">
                          {language === 'or' ? entry.authorityEndorsementOr : edMeta.authority}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedPanjika(entry.edition);
                            saveSelectedPanjikaEdition(entry.edition.id);
                            setIsPanjikaCompareOpen(false);
                            showCalendarToast(
                              language === 'or'
                                ? `${entry.edition.nameOr} କୁ ସଫଳତାର ସହ ପରିବର୍ତ୍ତନ କରାଗଲା`
                                : language === 'hi'
                                ? `${entry.edition.nameHi} सक्रिय किया गया`
                                : `Switched to ${entry.edition.nameEn}`,
                              2500
                            );
                          }}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1 shrink-0 ${
                            isCurrentlySelected
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 pointer-events-none'
                              : 'bg-amber-500/20 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border border-amber-500/40 font-bold shadow-sm'
                          }`}
                        >
                          {isCurrentlySelected ? (
                            <>
                              <CheckCircle className="w-3.5 h-3.5" />
                              <span>{language === 'or' ? 'ଚୟନିତ ଅଛି' : language === 'hi' ? 'चयनित' : 'Selected'}</span>
                            </>
                          ) : (
                            <>
                              <span>{language === 'or' ? 'ଏହି ପାଞ୍ଜି ଚୟନ କରନ୍ତୁ' : language === 'hi' ? 'यह पंचांग चुनें' : 'Select Edition'}</span>
                              <ChevronRight className="w-3.5 h-3.5" />
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* 3. Interactive Web Calendar UI (Hidden during window.print) */}
      <div className="space-y-3.5 sm:space-y-5 max-w-[1380px] mx-auto pb-28 md:pb-16 print:hidden no-print relative">
        {/* Immersive cosmic sky behind the whole front page */}
        <CosmicBackground3D />
        <div className="relative z-10 space-y-3.5 sm:space-y-5">
        {/* Portaled Bottom Snackbar Toast (Always visible, never hidden behind Header) */}
        {copiedToast &&
          (typeof document !== 'undefined'
            ? createPortal(
                <div
                  role="status"
                  aria-live="polite"
                  data-testid="calendar-toast"
                  className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[9999] max-w-[92vw] pointer-events-none bg-gradient-to-r from-emerald-600 to-teal-600 border border-emerald-300/60 text-white font-bold text-xs sm:text-sm px-4 py-2.5 rounded-2xl shadow-[0_12px_32px_rgba(0,0,0,0.65)] flex items-center gap-2"
                >
                  <CheckCircle className="w-4 h-4 text-white shrink-0" />
                  <span className="truncate">{copiedToast}</span>
                </div>,
                document.body
              )
            : null)}

        {/* Month Command Center — Zero backdrop-blur & zero blur-3xl for instant 144Hz+ smoothness */}
      <div
        className="relative rounded-2xl sm:rounded-3xl p-3 sm:p-5 border-2 border-cosmic-gold/35 shadow-xl overflow-hidden print:border-none print:shadow-none"
        style={{
          background:
            'radial-gradient(ellipse 45% 65% at 96% 8%, rgba(251,191,36,0.11), transparent 65%), radial-gradient(ellipse 40% 65% at 4% 92%, rgba(34,211,238,0.09), transparent 65%), linear-gradient(90deg, #070b1a, #0d1b33, #070b1a)'
        }}
      >

        <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-2.5 sm:gap-5">
          {/* Main Title & Almanac Details */}
          <div className="space-y-1.5 sm:space-y-2 w-full lg:w-auto min-w-0">
            {!isMobileViewport && (
            <div className="inline-flex max-w-full items-start sm:items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-1.5 rounded-2xl sm:rounded-full bg-cosmic-gold/15 border border-cosmic-gold/30 text-[10.5px] sm:text-xs font-bold text-cosmic-gold leading-snug">
              <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
              <span className="whitespace-normal break-words py-0.5 leading-snug min-w-0">
                {isPanIndiaEdition || !isOdishaState
                  ? language === 'or'
                    ? `${selectedDayInfo.regionalCalendar.calendarName.or} (${formatNumber(PANJIKA_MIN_YEAR)}–${formatNumber(PANJIKA_MIN_YEAR + PANJIKA_YEAR_COUNT - 1)}+) • ${selectedDayInfo.regionalCalendar.primaryEra.or}`
                    : language === 'hi'
                    ? `${selectedDayInfo.regionalCalendar.calendarName.hi} (${formatNumber(PANJIKA_MIN_YEAR)}–${formatNumber(PANJIKA_MIN_YEAR + PANJIKA_YEAR_COUNT - 1)}+) • ${selectedDayInfo.regionalCalendar.primaryEra.hi}`
                    : `${selectedDayInfo.regionalCalendar.calendarName.en} (${PANJIKA_MIN_YEAR}–${PANJIKA_MIN_YEAR + PANJIKA_YEAR_COUNT - 1}+) • ${selectedDayInfo.regionalCalendar.primaryEra.en}`
                  : language === 'or'
                  ? `ଚିରନ୍ତନ ଓଡ଼ିଆ ସୌର ପାଞ୍ଜି (${formatNumber(PANJIKA_MIN_YEAR)}–${formatNumber(PANJIKA_MIN_YEAR + PANJIKA_YEAR_COUNT - 1)}+) • ${heroSolarSpanInfo.activeSolar.nameOr} ମାସ (${heroSolarSpanInfo.activeSolar.seasonOr} ଋତୁ)`
                  : language === 'hi'
                  ? `चिरंतन ओड़िया सौर पंचांग (${formatNumber(PANJIKA_MIN_YEAR)}–${formatNumber(PANJIKA_MIN_YEAR + PANJIKA_YEAR_COUNT - 1)}+) • ${heroSolarSpanInfo.activeSolar.nameHi} मास (${heroSolarSpanInfo.activeSolar.seasonHi} ऋतु)`
                  : `Perpetual Odia Solar Almanac (${PANJIKA_MIN_YEAR}–${PANJIKA_MIN_YEAR + PANJIKA_YEAR_COUNT - 1}+) • ${heroSolarSpanInfo.activeSolar.nameEn} (${heroSolarSpanInfo.activeSolar.seasonEn})`}
              </span>
            </div>
            )}

            <div className="flex items-start justify-between gap-2">
              <h1 className="text-lg sm:text-3xl md:text-4xl font-black bg-gradient-to-r from-amber-300 via-cosmic-gold to-yellow-100 bg-clip-text text-transparent font-serif leading-[1.35] sm:leading-[1.45] py-0.5 min-w-0">
                {isPanIndiaEdition || !isOdishaState
                  ? selectedDayInfo.regionalCalendar.isSolarPrimary
                    ? (monthDays[0] && monthDays[monthDays.length - 1] && monthDays[0].regionalCalendar.primaryMonthName[language] !== monthDays[monthDays.length - 1].regionalCalendar.primaryMonthName[language]
                        ? `${monthDays[0].regionalCalendar.primaryMonthName[language]} – ${monthDays[monthDays.length - 1].regionalCalendar.primaryMonthName[language]}`
                        : selectedDayInfo.regionalCalendar.primaryMonthName[language])
                    : selectedDayInfo.lunarMonthName[language]
                  : heroSolarSpanInfo[language === 'or' ? 'spanOr' : language === 'hi' ? 'spanHi' : 'spanEn']}{' '}
                • {GREGORIAN_MONTH_NAMES[language][currentMonth]} {formatNumber(currentYear)}
              </h1>
              {isMobileViewport && (
                <div className="flex items-center gap-1 shrink-0 pt-0.5">
                  <button
                    type="button"
                    onClick={jumpToToday}
                    className="px-2 py-1.5 rounded-xl bg-cosmic-gold/20 border border-cosmic-gold/50 text-cosmic-gold text-[10.5px] font-black cursor-pointer active:scale-95 whitespace-nowrap"
                  >
                    {t('today_btn')}
                  </button>
                  <button
                    type="button"
                    data-testid="mobile-controls-toggle"
                    onClick={() => setMobileControlsOpen((v) => !v)}
                    aria-expanded={mobileControlsOpen}
                    className={`px-2.5 py-1.5 rounded-xl border text-[10.5px] font-bold flex items-center gap-1 cursor-pointer active:scale-95 whitespace-nowrap ${
                      mobileControlsOpen
                        ? 'bg-amber-400 text-slate-950 border-amber-200 font-black'
                        : 'bg-white/10 text-amber-200 border-amber-400/40'
                    }`}
                  >
                    <SlidersHorizontal className="w-3 h-3" />
                    <span>{language === 'or' ? 'ପାଞ୍ଜି/ସ୍ଥାନ' : language === 'hi' ? 'पंचांग/स्थान' : 'Settings'}</span>
                  </button>
                </div>
              )}
            </div>

            {!isMobileViewport && (
            <p className="hidden sm:block text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              {language === 'or'
                ? selectedPanjika.descriptionOr
                : language === 'hi'
                ? selectedPanjika.descriptionHi
                : selectedPanjika.descriptionEn}
            </p>
            )}

            {/* Active Panjika Tradition & Season Badges (100% Pure Trilingual — Zero Script Leak!) */}
            <div className="mt-1 sm:mt-2 inline-flex flex-wrap items-center gap-1.5 sm:gap-2 p-1.5 sm:p-2 rounded-2xl bg-amber-950/35 border border-amber-500/30 text-[10.5px] sm:text-xs">
              <span className="font-bold text-amber-300 flex items-center gap-1">
                <span>📜</span>
                <span>{language === 'or' ? selectedPanjika.nameOr : language === 'hi' ? selectedPanjika.nameHi : selectedPanjika.nameEn}</span>
              </span>
              {!isMobileViewport && (
                <>
                  <span className="text-slate-500 hidden sm:inline">•</span>
                  <span className="text-slate-300 text-[10.5px] sm:text-[11px]">
                    {activePanjikaMeta.authority}
                  </span>
                </>
              )}
              {selectedDayInfo.rituInfo && (
                <>
                  <span className="text-slate-500">•</span>
                  <span className="text-emerald-400 text-[10px] sm:text-[11px] font-bold">
                    🍂 {language === 'or' ? selectedDayInfo.rituInfo.or : language === 'hi' ? selectedDayInfo.rituInfo.hi : selectedDayInfo.rituInfo.en}
                  </span>
                </>
              )}
              <span className="text-slate-500">•</span>
              <span className="text-cyan-300 text-[10px] sm:text-[11px] font-mono break-words">
                {(() => {
                  const rawCity = selectedCity[language === 'or' ? 'nameOr' : language === 'hi' ? 'nameHi' : 'nameEn'];
                  const cleanCity = stripStateSuffix(rawCity, selectedStateLabel[language]);
                  const placePrefix =
                    cleanCity.toLowerCase() === selectedStateLabel[language].toLowerCase()
                      ? `📍 ${cleanCity}`
                      : `📍 ${cleanCity} • 🏛️ ${selectedStateLabel[language]}`;
                  if (isMobileViewport && !mobileControlsOpen) return placePrefix;
                  const absLat = formatNumber(Math.abs(selectedCity.lat).toFixed(2));
                  const absLon = formatNumber(Math.abs(selectedCity.lon).toFixed(2));
                  const ns =
                    language === 'or'
                      ? selectedCity.lat >= 0 ? 'ଉ' : 'ଦ'
                      : language === 'hi'
                      ? selectedCity.lat >= 0 ? 'उ.' : 'द.'
                      : selectedCity.lat >= 0 ? 'N' : 'S';
                  const ew =
                    language === 'or'
                      ? selectedCity.lon >= 0 ? 'ପୂ' : 'ପ'
                      : language === 'hi'
                      ? selectedCity.lon >= 0 ? 'पू.' : 'प.'
                      : selectedCity.lon >= 0 ? 'E' : 'W';
                  return `${placePrefix} (${absLat}°${ns}, ${absLon}°${ew})`;
                })()}
              </span>
            </div>
          </div>

          {/* Right Action Widgets, Panjika Edition & Multi-City Selector (expanded cleanly on Desktop or when mobileSettings toggled) */}
          {(!isMobileViewport || mobileControlsOpen) && (
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-2.5 w-full lg:w-auto print:hidden">
            {/* Panjika Edition Selector */}
            <div className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-950/60 via-cosmic-950 to-amber-950/60 border border-amber-500/50 text-xs shadow-inner min-h-[38px]">
              <BookOpen className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <select
                value={selectedPanjika.id}
                onChange={(e) => {
                  const ed = ALL_PANCHANG_EDITIONS.find(p => p.id === e.target.value);
                  if (ed) {
                    const targetState = getDefaultStateForPanchangEdition(ed.id, selectedStateEn);
                    if (targetState && targetState !== selectedStateEn) {
                      const nextLoc = getRepresentativeLocationForState(targetState);
                      applySelectedLocation(nextLoc, undefined, 3400, ed);
                    } else {
                      setSelectedPanjika(ed);
                      saveSelectedPanjikaEdition(ed.id);
                    }
                  }
                }}
                className="bg-transparent text-xs font-bold text-amber-300 focus:outline-none cursor-pointer w-full truncate pr-1"
                title={t('select_panjika')}
              >
                {!isOdishaState ? (
                  <>
                    <option disabled value="" className="bg-slate-900 text-cyan-400 font-bold py-1">
                      ── 🇮🇳 {language === 'or' ? 'ସର୍ବଭାରତୀୟ ପଞ୍ଚାଙ୍ଗ (୨୮ ରାଜ୍ୟ ଓ ୮ UT)' : language === 'hi' ? 'अखिल भारतीय पंचांग (२८ राज्य व ८ UT)' : 'Pan-India Panchang Systems (All States)'} ──
                    </option>
                    {PAN_INDIA_PANCHANG_EDITIONS.map(p => (
                      <option key={p.id} value={p.id} className="bg-cosmic-950 text-slate-200">
                        🇮🇳 {language === 'or' ? p.nameOr : language === 'hi' ? p.nameHi : p.nameEn}
                      </option>
                    ))}
                  </>
                ) : (
                  <>
                    <option disabled value="" className="bg-slate-900 text-amber-400 font-bold py-1">
                      ── 🛕 {language === 'or' ? 'ଓଡ଼ିଶାର ୬ ପ୍ରାମାଣିକ ପାଞ୍ଜି' : language === 'hi' ? 'ओडिशा के ६ प्रामाणिक पंचांग' : 'Odisha 6 Traditional Panjikas'} ──
                    </option>
                    {ODIA_PANJIKA_EDITIONS.map(p => (
                      <option key={p.id} value={p.id} className="bg-cosmic-950 text-slate-200">
                        📜 {language === 'or' ? p.nameOr : language === 'hi' ? p.nameHi : p.nameEn}
                      </option>
                    ))}
                    <option disabled value="" className="bg-slate-900 text-cyan-400 font-bold py-1">
                      ── 🇮🇳 {language === 'or' ? 'ସର୍ବଭାରତୀୟ ପଞ୍ଚାଙ୍ଗ (୨୮ ରାଜ୍ୟ ଓ ୮ UT)' : language === 'hi' ? 'अखिल भारतीय पंचांग (२८ राज्य व ८ UT)' : 'Pan-India Panchang Systems (All States)'} ──
                    </option>
                    {PAN_INDIA_PANCHANG_EDITIONS.map(p => (
                      <option key={p.id} value={p.id} className="bg-cosmic-950 text-slate-200">
                        🇮🇳 {language === 'or' ? p.nameOr : language === 'hi' ? p.nameHi : p.nameEn}
                      </option>
                    ))}
                  </>
                )}
              </select>
            </div>

            {/* Dedicated 1-Click All-India 36-State / UT Selector (Always Shows Active State!) */}
            <div className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-cosmic-900/95 border border-cyan-400/45 text-xs shadow-inner min-h-[38px]">
              <span className="text-xs shrink-0" aria-hidden="true">🏛️</span>
              <select
                data-testid="calendar-state-select"
                aria-label={language === 'or' ? 'ରାଜ୍ୟ ବାଛନ୍ତୁ' : language === 'hi' ? 'राज्य चुनें' : 'Select State or UT'}
                value={allIndiaStates.some((s) => s.en === selectedStateEn) ? selectedStateEn : 'Odisha'}
                onChange={(e) => {
                  const nextState = e.target.value;
                  if (nextState && nextState !== selectedStateEn) {
                    applySelectedLocation(getRepresentativeLocationForState(nextState));
                  }
                }}
                className="bg-transparent text-xs font-bold text-cyan-200 focus:outline-none cursor-pointer w-full truncate pr-1"
                title={language === 'or' ? 'ଭାରତର ୩୬ ରାଜ୍ୟ / କେନ୍ଦ୍ରଶାସିତ ଅଞ୍ଚଳ ବାଛନ୍ତୁ' : language === 'hi' ? 'भारत के ३६ राज्य / केंद्रशासित प्रदेश चुनें' : 'Select any of 36 Indian States & UTs'}
              >
                {allIndiaStates.map((st) => (
                  <option key={st.en} value={st.en} className="bg-cosmic-950 text-slate-100">
                    {st[language]}
                  </option>
                ))}
              </select>
            </div>

            {/* District / City Selector with Live GPS Trigger */}
            <div className="flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-xl bg-cosmic-900/90 border border-slate-700/80 text-xs shadow-inner min-h-[38px]">
              <button
                type="button"
                onClick={handleDetectGPS}
                disabled={isLocatingGPS}
                className={`p-1 rounded-lg transition-all cursor-pointer touch-manipulation active:scale-95 shrink-0 ${
                  isLocatingGPS
                    ? 'animate-spin text-amber-400'
                    : selectedCity.id.startsWith('gps_')
                    ? 'text-emerald-400 hover:text-emerald-300'
                    : 'text-cyan-400 hover:text-cyan-300'
                }`}
                title={
                  language === 'or'
                    ? 'ମୋବାଇଲ୍ GPS ରୁ ପ୍ରକୃତ ସ୍ଥାନ ସନ୍ଧାନ କରନ୍ତୁ'
                    : language === 'hi'
                    ? 'मोबाइल GPS से स्थान पहचानें'
                    : 'Detect Live Location via GPS'
                }
              >
                <Navigation className={`w-3.5 h-3.5 ${isLocatingGPS ? 'animate-pulse' : ''}`} />
              </button>
              <select
                data-testid="calendar-district-select"
                value={selectedDistrictOptionId}
                onChange={(e) => {
                  const val = e.target.value;
                  const distHit = stateDistricts.find(
                    (d) => buildDistrictLocationId(selectedStateEn, d.en) === val
                  );
                  if (distHit) {
                    const sameAsState = distHit.en.trim().toLowerCase() === selectedStateLabel.en.trim().toLowerCase();
                    applySelectedLocation({
                      id: val,
                      nameEn: sameAsState ? distHit.en : `${distHit.en} (${selectedStateLabel.en})`,
                      nameHi: sameAsState ? distHit.hi : `${distHit.hi} (${selectedStateLabel.hi})`,
                      nameOr: sameAsState ? distHit.or : `${distHit.or} (${selectedStateLabel.or})`,
                      lat: distHit.lat,
                      lon: distHit.lon,
                      districtOr: distHit.or,
                      stateEn: selectedStateEn,
                    } as OdishaCityLocation);
                  }
                }}
                className="bg-transparent text-xs font-bold text-slate-200 focus:outline-none cursor-pointer w-full truncate pr-1"
              >
                <option disabled value="" className="bg-slate-900 text-amber-400 font-bold py-1">
                  ── 🏛️ {language === 'or'
                    ? `${selectedStateLabel.or}ର ସମସ୍ତ ${formatNumber(stateDistricts.length)} ଜିଲ୍ଲା`
                    : language === 'hi'
                    ? `${selectedStateLabel.hi} के सभी ${formatNumber(stateDistricts.length)} ज़िले`
                    : `All ${stateDistricts.length} ${selectedStateLabel.en} Districts`} ──
                </option>
                {stateDistricts.map((d) => {
                  const optId = buildDistrictLocationId(selectedStateEn, d.en);
                  const optLabel =
                    language === 'or'
                      ? d.or
                      : language === 'hi'
                      ? d.hi
                      : d.en;
                  return (
                    <option key={optId} value={optId} className="bg-cosmic-950 text-slate-200">
                      {optLabel}
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Dedicated 6-Digit Offline PIN Code Picker Button */}
            <button
              type="button"
              data-testid="open-district-picker"
              onClick={() => setIsDistrictPickerOpen(true)}
              className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-200 border border-cyan-400/50 text-xs font-bold transition-all cursor-pointer shadow-sm active:scale-95 touch-manipulation min-h-[38px]"
              title={
                language === 'or'
                  ? '୬-ଅଙ୍କ PIN କୋଡ୍ ଦେଇ ନିଜ ଗ୍ରାମ / ପୋଷ୍ଟ ଅଫିସ୍ ବାଛନ୍ତୁ (୧୯,୨୩୮ ପିନକୋଡ୍ ଅଫଲାଇନ୍)'
                  : language === 'hi'
                  ? '६-अंक पिनकोड डालकर अपना गाँव / डाकघर चुनें (१९,२३८ पिनकोड ऑफ़लाइन)'
                  : 'Enter 6-digit PIN Code to select exact Post Office / Town (19,238 Offline PINs)'
              }
            >
              <MapPin className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
              <span>
                {language === 'or'
                  ? 'PIN କୋଡ୍'
                  : language === 'hi'
                  ? 'पिन कोड'
                  : 'PIN Code'}
              </span>
            </button>

            {/* Today Jump Button */}
            <button
              type="button"
              onClick={jumpToToday}
              className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-cosmic-gold/20 hover:bg-cosmic-gold/30 text-cosmic-gold border border-cosmic-gold/50 text-xs font-bold transition-all cursor-pointer shadow-sm active:scale-95 touch-manipulation min-h-[38px]"
              title={language === 'or' ? 'ଆଜିର ତାରିଖକୁ ଯାଆନ୍ତୁ' : language === 'hi' ? 'आज की तारीख पर जाएं' : 'Jump to Today'}
            >
              <CalendarIcon className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>{t('today_btn')}</span>
            </button>

            {/* Print Preview Button */}
            <button
              type="button"
              onClick={() => setIsPrintPreviewOpen(true)}
              className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-cosmic-gold/20 hover:bg-cosmic-gold/30 text-cosmic-gold border border-cosmic-gold/50 text-xs font-bold transition-all cursor-pointer shadow-sm active:scale-95 touch-manipulation min-h-[38px]"
              title={
                language === 'or'
                  ? 'କ୍ୟାଲେଣ୍ଡର ପ୍ରାକ୍‌ଦର୍ଶନ ଓ PDF ପ୍ରିଣ୍ଟ ଷ୍ଟୁଡିଓ'
                  : language === 'hi'
                  ? 'कैलेंडर पूर्वावलोकन एवं PDF प्रिंट स्टूडियो'
                  : 'Wall Calendar Print Preview & PDF Studio'
              }
            >
              <Printer className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>{language === 'or' ? 'ପ୍ରିଣ୍ଟ କ୍ୟାଲେଣ୍ଡର' : language === 'hi' ? 'प्रिंट कैलेंडर' : 'Print'}</span>
            </button>
          </div>
          )}
        </div>

        {/* Year, Month Stepper & Mode Switcher Bar */}
        <div className="mt-3.5 sm:mt-4 pt-3 sm:pt-3.5 border-t border-slate-800 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5 sm:gap-3 print:hidden">
          {/* Month & Year Stepper Controls */}
          <div className="flex items-center justify-between sm:justify-start gap-1.5 sm:gap-2 bg-cosmic-950/90 border border-slate-800 rounded-2xl p-1.5 shadow-xl w-full sm:w-auto">
            <button
              type="button"
              onClick={prevMonth}
              disabled={currentYear <= minCalendarYear && currentMonth === 0}
              className="p-2 rounded-xl text-slate-300 hover:text-cosmic-gold hover:bg-white/5 transition-colors cursor-pointer touch-manipulation active:scale-95 shrink-0 disabled:opacity-35 disabled:cursor-not-allowed"
              title={language === 'or' ? 'ପୂର୍ବ ମାସ' : language === 'hi' ? 'पिछला माह' : 'Previous Month'}
              aria-label={language === 'or' ? 'ପୂର୍ବ ମାସ' : language === 'hi' ? 'पिछला माह' : 'Previous Month'}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {/* Month Dropdown */}
            <select
              value={currentMonth}
              onChange={(e) => setCurrentMonth(parseInt(e.target.value, 10))}
              className="bg-transparent text-xs font-bold text-cosmic-gold focus:outline-none cursor-pointer px-2 py-1 text-center flex-1 sm:flex-none"
            >
              {GREGORIAN_MONTH_NAMES[language].map((mName, idx) => (
                <option key={idx} value={idx} className="bg-cosmic-950 text-slate-200">
                  {mName}
                </option>
              ))}
            </select>

            {/* Perpetual Lifetime Year Dropdown (1900–2150+ & unlimited stepper) */}
            <select
              data-testid="calendar-year-select"
              value={currentYear}
              onChange={(e) => setCurrentYear(parseInt(e.target.value, 10))}
              className="bg-transparent text-xs font-bold text-amber-300 focus:outline-none cursor-pointer px-2 py-1 border-l border-slate-800 text-center flex-1 sm:flex-none"
            >
              {perpetualYearOptions.map(yr => (
                <option key={yr} value={yr} className="bg-cosmic-950 text-slate-200">
                  {formatNumber(yr)}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={nextMonth}
              disabled={currentYear >= maxCalendarYear && currentMonth === 11}
              className="p-2 rounded-xl text-slate-300 hover:text-cosmic-gold hover:bg-white/5 transition-colors cursor-pointer touch-manipulation active:scale-95 shrink-0 disabled:opacity-35 disabled:cursor-not-allowed"
              title={language === 'or' ? 'ପର ମାସ' : language === 'hi' ? 'अगला माह' : 'Next Month'}
              aria-label={language === 'or' ? 'ପର ମାସ' : language === 'hi' ? 'अगला माह' : 'Next Month'}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* View Mode Switcher Pills — Single-row swipeable pill strip with mobile scroll buttons, clean wrap on desktop */}
          <div className="flex items-center gap-1 w-full md:w-auto min-w-0">
            <button
              type="button"
              onClick={() => viewModeTabsRef.current?.scrollBy({ left: -160, behavior: 'smooth' })}
              aria-label={language === 'or' ? 'କ୍ୟାଲେଣ୍ଡର ଦୃଶ୍ୟ ବାମକୁ ସ୍କ୍ରୋଲ୍ କରନ୍ତୁ' : language === 'hi' ? 'कैलेंडर दृश्य बाएँ स्क्रॉल करें' : 'Scroll calendar views left'}
              className="md:hidden p-1.5 rounded-xl bg-cosmic-950/90 border border-slate-800 text-amber-300 hover:text-amber-200 shrink-0 cursor-pointer active:scale-95"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <div
              ref={viewModeTabsRef}
              data-testid="calendar-view-mode-tabs"
              data-horizontal-scroll="true"
              className="flex flex-1 md:flex-initial min-w-0 flex-nowrap md:flex-wrap items-center gap-1.5 p-1 bg-cosmic-950/90 border border-slate-800 rounded-2xl shadow-xl w-full md:w-auto overflow-x-auto no-scrollbar scroll-smooth"
            >
              {[
                { id: 'month', label: t('view_month'), icon: <CalendarDays className="w-3.5 h-3.5" /> },
                { id: 'week', label: t('view_week'), icon: <Clock className="w-3.5 h-3.5" /> },
                { id: 'daily', label: t('view_daily'), icon: <BookOpen className="w-3.5 h-3.5" /> },
                { id: 'festivals', label: t('view_festivals'), icon: <Award className="w-3.5 h-3.5" /> },
                { id: 'muhurta', label: language === 'or' ? 'ଶୁଭ ମୁହୂର୍ତ୍ତ' : language === 'hi' ? 'शुभ मुहूर्त' : 'Shubha Muhurta', icon: <Sparkles className="w-3.5 h-3.5" /> },
                { id: 'srimandir', label: language === 'or' ? 'ଶ୍ରୀମନ୍ଦିର ନୀତି ଓ ଭୋଗ' : language === 'hi' ? 'श्रीमंदिर नीति व भोग' : 'Srimandir Niti & Bhoga', icon: <Flame className="w-3.5 h-3.5" /> },
                { id: 'eclipses', label: language === 'or' ? 'ଗ୍ରହଣ ସୂଚୀ' : language === 'hi' ? 'ग्रहण सूची' : 'Eclipses', icon: <Moon className="w-3.5 h-3.5" /> }
              ].filter(m => isOdishaState || m.id !== 'srimandir').map(m => (
                <button
                  key={m.id}
                  type="button"
                  data-view-mode={m.id}
                  onClick={(e) => {
                    setViewMode(m.id as CalendarViewMode);
                    e.currentTarget.scrollIntoView?.({ behavior: 'smooth', inline: 'center', block: 'nearest' });
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 sm:py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border whitespace-nowrap shrink-0 touch-manipulation active:scale-95 focus:outline-none ${
                    viewMode === m.id
                      ? 'bg-gradient-to-r from-cosmic-gold to-yellow-400 text-slate-950 focus:text-slate-950 border-white shadow-md'
                      : 'bg-transparent text-slate-300 focus:text-slate-100 border-transparent hover:text-white hover:bg-white/5'
                  }`}
                >
                  {m.icon}
                  <span>{m.label}</span>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => viewModeTabsRef.current?.scrollBy({ left: 160, behavior: 'smooth' })}
              aria-label={language === 'or' ? 'କ୍ୟାଲେଣ୍ଡର ଦୃଶ୍ୟ ଡାହାଣକୁ ସ୍କ୍ରୋଲ୍ କରନ୍ତୁ' : language === 'hi' ? 'कैलेंडर दृश्य दाएँ स्क्रॉल करें' : 'Scroll calendar views right'}
              className="md:hidden p-1.5 rounded-xl bg-cosmic-950/90 border border-slate-800 text-amber-300 hover:text-amber-200 shrink-0 cursor-pointer active:scale-95"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Month Festivals & Events Quick-Carousel (Desktop inline above grid; on Mobile inside Chapter 2 'festivals' Hub) */}
      {!isMobileViewport && upcomingMonthFestivals.length > 0 && viewMode === 'month' && (
        <div className="relative bg-gradient-to-r from-[#070b1a] via-[#0e1c36] to-[#070b1a] border border-cosmic-gold/30 rounded-2xl sm:rounded-3xl p-3 sm:p-4 shadow-xl">
          {/* Header with Title and Scroll Controls */}
          <div className="flex items-center justify-between gap-3 mb-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
              <h3 className="text-xs sm:text-sm font-bold text-amber-300 uppercase tracking-wider">
                {language === 'or'
                  ? `ଏହି ମାସର ପର୍ବପର୍ବାଣି (${formatNumber(upcomingMonthFestivals.length)})`
                  : language === 'hi'
                  ? `इस माह के पर्व एवं त्योहार (${formatNumber(upcomingMonthFestivals.length)})`
                  : `Festivals in this Month (${upcomingMonthFestivals.length})`}
              </h3>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[11px] text-slate-400 hidden md:inline">
                {language === 'or'
                  ? 'ସ୍କ୍ରୋଲ୍ ବଟନ୍ ବା ମାଉସ୍ ହ୍ୱିଲ୍ ବ୍ୟବହାର କରନ୍ତୁ'
                  : language === 'hi'
                  ? 'स्क्रॉल बटन या माउस व्हील से देखें'
                  : 'Use arrow buttons or mouse wheel to scroll'}
              </span>

              {/* Navigation Left / Right Buttons */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => scrollCarousel('left')}
                  disabled={!canScrollLeft}
                  className={`p-1.5 rounded-xl border transition-all cursor-pointer ${
                    canScrollLeft
                      ? 'bg-cosmic-900 text-amber-400 border-cosmic-gold/40 hover:bg-amber-500 hover:text-slate-950 active:scale-95 shadow-sm'
                      : 'bg-slate-900/50 text-slate-600 border-slate-800 cursor-not-allowed opacity-40'
                  }`}
                  title={language === 'or' ? 'ପୂର୍ବ ପର୍ବ ଦେଖନ୍ତୁ' : language === 'hi' ? 'पूर्व पर्व देखें' : 'Scroll left'}
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollCarousel('right')}
                  disabled={!canScrollRight}
                  className={`p-1.5 rounded-xl border transition-all cursor-pointer ${
                    canScrollRight
                      ? 'bg-cosmic-900 text-amber-400 border-cosmic-gold/40 hover:bg-amber-500 hover:text-slate-950 active:scale-95 shadow-sm'
                      : 'bg-slate-900/50 text-slate-600 border-slate-800 cursor-not-allowed opacity-40'
                  }`}
                  title={language === 'or' ? 'ପରବର୍ତ୍ତୀ ପର୍ବ ଦେଖନ୍ତୁ' : language === 'hi' ? 'अगले पर्व देखें' : 'Scroll right'}
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Carousel Container with Scroll Shadows & Wheel/Drag Handlers */}
          <div className="relative group">
            {/* Left Edge Fade Indicator */}
            {canScrollLeft && (
              <div className="absolute left-0 top-0 bottom-2 w-8 bg-gradient-to-r from-cosmic-950 to-transparent pointer-events-none z-10" />
            )}

            {/* Right Edge Fade Indicator */}
            {canScrollRight && (
              <div className="absolute right-0 top-0 bottom-2 w-8 bg-gradient-to-l from-cosmic-950 to-transparent pointer-events-none z-10" />
            )}

            {/* Horizontal Scroll Cards Track */}
            <div
              ref={festivalCarouselRef}
              data-horizontal-scroll="true"
              onWheel={handleCarouselWheel}
              onMouseDown={handleCarouselMouseDown}
              onMouseMove={handleCarouselMouseMove}
              onMouseUp={handleCarouselMouseUp}
              onMouseLeave={handleCarouselMouseUp}
              className="relative flex items-stretch gap-2.5 sm:gap-3 overflow-x-auto pb-1.5 pt-0.5 no-scrollbar scroll-smooth cursor-grab active:cursor-grabbing select-none"
            >
              {upcomingMonthFestivals.map((item, idx) => {
                const isSelected = selectedDay === item.dayOfMonth;
                const diff = item.daysDiff;
                let badgeBg = 'bg-slate-800 text-slate-300 border-slate-700';
                let badgeLabel = '';

                if (diff === 0) {
                  badgeBg = 'bg-rose-500 text-white border-rose-400 font-black';
                  badgeLabel = language === 'or' ? '🔥 ଆଜି' : language === 'hi' ? '🔥 आज' : '🔥 Today';
                } else if (diff === 1) {
                  badgeBg = 'bg-amber-500 text-slate-950 border-amber-300 font-bold';
                  badgeLabel = language === 'or' ? '⚡ କାଲି' : language === 'hi' ? '⚡ कल' : '⚡ Tomorrow';
                } else if (diff > 1 && diff <= 30) {
                  badgeBg = 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 font-bold';
                  badgeLabel = language === 'or' ? `${formatNumber(diff)} ଦିନ ପରେ` : language === 'hi' ? `${formatNumber(diff)} दिन बाद` : `In ${diff} days`;
                } else if (diff < 0) {
                  badgeBg = 'bg-slate-800/80 text-slate-400 border-slate-700';
                  badgeLabel = language === 'or' ? 'ଅତୀତ' : language === 'hi' ? 'बीता' : 'Past';
                }

                const weekdayFull = tVaara(item.dayInfo.panjika.vaara);

                return (
                  <button
                    key={`${item.dayOfMonth}-${idx}`}
                    data-fest-idx={idx}
                    type="button"
                    onClick={() => {
                      setSelectedDay(item.dayOfMonth);
                      const el = document.getElementById(`calendar-day-${item.dayOfMonth}`);
                      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                    }}
                    className={`min-w-[196px] sm:min-w-[230px] max-w-[245px] p-2.5 sm:p-3 rounded-2xl border text-left transition-all flex flex-col justify-between cursor-pointer group shrink-0 ${
                      isSelected
                        ? 'bg-gradient-to-b from-amber-500/25 via-cosmic-900 to-cosmic-950 border-amber-400 shadow-lg shadow-amber-500/20 ring-2 ring-amber-400/50 scale-[1.02]'
                        : 'bg-cosmic-950/70 border-slate-800 hover:border-amber-500/50 hover:bg-cosmic-900/60'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1 mb-1.5">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full border bg-white/5 text-amber-300 border-white/10">
                          {formatNumber(item.dayOfMonth)} {GREGORIAN_MONTH_NAMES[language][currentMonth]}
                        </span>
                        {badgeLabel && (
                          <span className={`text-[10px] px-2 py-0.5 rounded-full border ${badgeBg}`}>
                            {badgeLabel}
                          </span>
                        )}
                      </div>

                      <div className="font-bold text-xs text-white group-hover:text-amber-300 transition-colors line-clamp-2 min-h-[32px] leading-snug">
                        🚩 {item.festival[language === 'or' ? 'nameOr' : language === 'hi' ? 'nameHi' : 'nameEn']}
                      </div>
                    </div>

                    <div className="mt-2.5 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
                      <span className="text-slate-300 font-medium">
                        {isOdishaState ? (
                          <>
                            {formatNumber(item.dayInfo.odiaSolarDay)}{' '}
                            {item.dayInfo.odiaSolarMonth[language === 'or' ? 'nameOr' : language === 'hi' ? 'nameHi' : 'nameEn']}
                          </>
                        ) : (
                          getNonOdishaPrimaryBadge(item.dayInfo, language)
                        )}
                      </span>
                      <span className="text-cyan-300 font-bold">{weekdayFull}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* VIEW MODE 1: MONTHLY GRID & MOBILE AGENDA LIST */}
      {viewMode === 'month' && (() => {
        const printToolsStripNode = (
          <div
            data-testid="calendar-print-tools-strip"
            className="mt-3.5 lg:mt-3.5 p-3 sm:p-3.5 rounded-2xl bg-gradient-to-r from-amber-950/50 via-[#121933] to-orange-950/40 border border-amber-400/35 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 shadow-lg"
          >
            <div className="flex items-start sm:items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-amber-400/20 border border-amber-400/45 flex items-center justify-center shrink-0">
                <Printer className="w-4 h-4 text-amber-300" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-black text-amber-200 leading-snug">
                  {language === 'or'
                    ? `A4 କାନ୍ଥ କ୍ୟାଲେଣ୍ଡର ପ୍ରିଣ୍ଟ ଷ୍ଟୁଡିଓ (${personalPrintPriceLabel} ବ୍ୟକ୍ତିଗତ / ${businessPrintPriceLabel} ଦୋକାନ ଲୋଗୋ)`
                    : language === 'hi'
                    ? `A4 वॉल कैलेंडर प्रिंट स्टूडियो (${personalPrintPriceLabel} व्यक्तिगत / ${businessPrintPriceLabel} दुकान लोगो)`
                    : `A4 Wall Calendar Print Studio (${personalPrintPriceLabel} Personal / ${businessPrintPriceLabel} Custom Shop Logo)`}
                </div>
                <div className="text-[10.5px] text-slate-300 leading-snug">
                  {language === 'or'
                    ? '୧ ଥର ମାଗଣା ଟ୍ରାଏଲ୍ (୧ ଆଡ୍) • ଜନ୍ମତିଥି/ଶ୍ରାଦ୍ଧ ଓ ପୂଜା ସାମଗ୍ରୀ ତାଲିକା ତଳେ ଅଛି'
                    : language === 'hi'
                    ? '१ निःशुल्क ट्रायल (१ विज्ञापन) • जन्मतिथि/श्राद्ध व पूजा सामग्री किट एक टैप में खोलें'
                    : '1 Free Ad-Unlock Trial • Plus 1-tap Janmatithi/Shraddha & Puja Samagri Kit'}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 shrink-0">
              <button
                type="button"
                data-testid="calendar-promo-print-btn"
                onClick={() => setIsPrintPreviewOpen(true)}
                className="px-2.5 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 hover:brightness-105 text-slate-950 font-black text-[11px] flex items-center justify-center gap-1 shadow cursor-pointer active:scale-95 whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5 shrink-0" />
                <span>{language === 'or' ? 'ପ୍ରିଣ୍ଟ ଷ୍ଟୁଡିଓ' : language === 'hi' ? 'प्रिंट स्टूडियो' : 'Print Studio'}</span>
              </button>
              <button
                type="button"
                data-testid="calendar-quick-poster-btn"
                onClick={() => jumpToTithiTool('status')}
                className="px-2.5 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/45 text-emerald-200 font-black text-[11px] flex items-center justify-center gap-1 cursor-pointer active:scale-95 whitespace-nowrap"
              >
                <span>🎬</span>
                <span>{language === 'or' ? 'ପୋଷ୍ଟର / ଭିଡିଓ' : language === 'hi' ? 'पोस्टर / वीडियो' : 'Poster & Video'}</span>
              </button>
              <button
                type="button"
                data-testid="calendar-quick-janmatithi-btn"
                onClick={() => jumpToTithiTool('tithi_calc')}
                className="px-2.5 py-2 rounded-xl bg-white/8 hover:bg-white/15 border border-amber-400/35 text-amber-200 font-bold text-[11px] flex items-center justify-center gap-1 cursor-pointer active:scale-95 whitespace-nowrap"
              >
                <span>🎂</span>
                <span>{language === 'or' ? 'ଜନ୍ମତିଥି / ଶ୍ରାଦ୍ଧ' : language === 'hi' ? 'जन्मतिथि/श्राद्ध' : 'Janmatithi'}</span>
              </button>
              <button
                type="button"
                data-testid="calendar-quick-pujakit-btn"
                onClick={() => jumpToTithiTool('puja_kit')}
                className="px-2.5 py-2 rounded-xl bg-orange-500/15 hover:bg-orange-500/25 border border-orange-400/40 text-orange-200 font-bold text-[11px] flex items-center justify-center gap-1 cursor-pointer active:scale-95 whitespace-nowrap"
              >
                <span>🪔</span>
                <span>{language === 'or' ? 'ପୂଜା ସାମଗ୍ରୀ' : language === 'hi' ? 'पूजा सामग्री' : 'Puja Kit'}</span>
              </button>
            </div>
          </div>
        );

        const advancedGuidanceNode = (
          <div className="dj-section-cv">
            <OdiaAdvancedDailyGuidance
              dayInfo={activeDaySelectedInfo}
              language={language}
              selectedPanjika={selectedPanjika}
              selectedCity={selectedCity}
              currentYear={currentYear}
              currentMonth={currentMonth}
              isViewingToday={isSelectedToday}
            />
          </div>
        );

        return (
        <div
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="space-y-4 lg:space-y-0 lg:grid lg:grid-cols-12 lg:gap-5 lg:items-start"
        >
          {/* Left: Spacious Crystal-Clear Calendar Surface (Zero backdrop-blur -> silky 144Hz scroll + anti-capture protection!) */}
          <div
            data-testid="monthly-calendar-panel"
            className="lg:col-span-8 dj-no-capture bg-[#090f22] border border-cosmic-gold/35 rounded-2xl sm:rounded-3xl p-2.5 sm:p-5 shadow-[0_18px_44px_rgba(0,0,0,0.6)]"
          >
            {/* Grid Controls: Quick Tithi Search, Layout Toggle (Grid / Mobile-Clear List) & Filter Pills */}
            <div className="space-y-3 mb-3 sm:mb-4">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 sm:gap-2.5">
                {/* Quick Tithi / Festival Search Input */}
                <div className="relative flex-1 w-full sm:max-w-sm">
                  <Search className="w-3.5 h-3.5 text-amber-400/80 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={gridSearchQuery}
                    onChange={(e) => setGridSearchQuery(e.target.value)}
                    placeholder={
                      language === 'or'
                        ? 'ମାସ ଭିତରେ ତିଥି ବା ପର୍ବ ଖୋଜନ୍ତୁ (ଯଥା: ଏକାଦଶୀ, ସୋମବାର...)'
                        : language === 'hi'
                        ? 'माह में तिथि या पर्व खोजें (जैसे: एकादशी, सोमवार...)'
                        : 'Search tithi or festival in this month...'
                    }
                    className="w-full bg-[#060a17] border border-amber-500/30 rounded-2xl pl-9 pr-8 py-2 text-xs text-slate-100 placeholder-slate-400 focus:outline-none focus:border-cosmic-gold/80 touch-manipulation"
                  />
                  {gridSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setGridSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer p-1"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Right Controls: Grid / Agenda List Switcher + Result Counter */}
                <div className="flex items-center justify-between sm:justify-end gap-2">
                  <div
                    role="group"
                    aria-label={language === 'or' ? 'କ୍ୟାଲେଣ୍ଡର ଲେଆଉଟ୍ ମୋଡ୍' : language === 'hi' ? 'कैलेंडर लेआउट मोड' : 'Calendar layout mode'}
                    className="inline-flex items-center p-0.5 rounded-xl bg-[#060a17] border border-slate-700/80"
                  >
                    <button
                      type="button"
                      data-testid="calendar-layout-grid"
                      onClick={() => setMonthLayoutMode('grid')}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer flex items-center gap-1 ${
                        monthLayoutMode === 'grid'
                          ? 'bg-amber-400 text-slate-950 font-black'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      <CalendarDays className="w-3.5 h-3.5" />
                      <span>{language === 'or' ? 'ଗ୍ରିଡ୍' : language === 'hi' ? 'ग्रिड' : 'Grid'}</span>
                    </button>
                    <button
                      type="button"
                      data-testid="calendar-layout-list"
                      onClick={() => setMonthLayoutMode('list')}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer flex items-center gap-1 ${
                        monthLayoutMode === 'list'
                          ? 'bg-amber-400 text-slate-950 font-black'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>{language === 'or' ? 'ସୂଚୀ' : language === 'hi' ? 'सूची' : 'List'}</span>
                    </button>
                  </div>

                  <div className="text-[11px] font-bold text-amber-300 bg-amber-500/12 border border-amber-500/30 px-2.5 py-1.5 rounded-xl flex items-center gap-1.5">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span className="whitespace-nowrap">
                      {matchingDaysCount === daysInMonth
                        ? (language === 'or'
                            ? `${formatNumber(daysInMonth)} ଦିନ`
                            : language === 'hi'
                            ? `${formatNumber(daysInMonth)} दिन`
                            : `${daysInMonth} days`)
                        : (language === 'or'
                            ? `${formatNumber(matchingDaysCount)} ଟି ମିଳିଲା`
                            : language === 'hi'
                            ? `${formatNumber(matchingDaysCount)} मिले`
                            : `${matchingDaysCount} matched`)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Category Filter Pills with Left/Right Scroll Arrows (Memoized counts -> 0 redundant filter passes!) */}
              <div className="relative flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => filterPillsRef.current?.scrollBy({ left: -180, behavior: 'smooth' })}
                  aria-label={language === 'or' ? 'ଫିଲ୍ଟର୍ ବାମକୁ ସ୍କ୍ରୋଲ୍ କରନ୍ତୁ' : language === 'hi' ? 'फ़िल्टर बाएँ स्क्रॉल करें' : 'Scroll filters left'}
                  className="hidden sm:flex items-center justify-center w-7 h-7 rounded-xl bg-[#060a17] border border-amber-500/30 text-amber-300 hover:bg-amber-500 hover:text-slate-950 transition-colors shrink-0 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <div
                  ref={filterPillsRef}
                  data-horizontal-scroll="true"
                  onWheel={(e) => {
                    if (e.deltaY !== 0) {
                      e.currentTarget.scrollLeft += e.deltaY;
                    }
                  }}
                  className="flex-1 flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1.5 cosmic-scrollbar mobile-touch-scroll pr-2 touch-pan-x"
                >
                  {[
                    { id: 'all', label: language === 'or' ? '🌟 ସବୁ ଦିନ' : language === 'hi' ? '🌟 सभी दिन' : '🌟 All Days', count: daysInMonth },
                    { id: 'ekadashi', label: language === 'or' ? '🌿 ଏକାଦଶୀ' : language === 'hi' ? '🌿 एकादशी' : '🌿 Ekadashi', count: monthFilterCounts.ekadashi },
                    { id: 'purnima_amavasya', label: language === 'or' ? '🌕/🌑 ପୂର୍ଣ୍ଣିମା ଓ ଅମାବାସ୍ୟା' : language === 'hi' ? '🌕/🌑 पूर्णिमा व अमावस्या' : '🌕/🌑 Purnima / Amavasya', count: monthFilterCounts.purnimaAmavasya },
                    { id: 'sankranti', label: language === 'or' ? '☀️ ସଂକ୍ରାନ୍ତି' : language === 'hi' ? '☀️ संक्रांति' : '☀️ Sankranti', count: monthFilterCounts.sankranti },
                    ...(isOdishaState
                      ? [{ id: 'besha', label: language === 'or' ? '👑 ଶ୍ରୀମନ୍ଦିର ବେଶ' : language === 'hi' ? '👑 श्रीमंदिर वेश' : '👑 Jagannath Besha', count: monthFilterCounts.besha }]
                      : []),
                    { id: 'muhurta', label: language === 'or' ? '💍 ଶୁଭ ମୁହୂର୍ତ୍ତ' : language === 'hi' ? '💍 शुभ मुहूर्त' : '💍 Shubha Muhurtas', count: monthFilterCounts.muhurta },
                    { id: 'holiday', label: language === 'or' ? '🚩 ସରକାରୀ ଛୁଟି' : language === 'hi' ? '🚩 सरकारी अवकाश' : '🚩 Govt Holidays', count: monthFilterCounts.holiday },
                    { id: 'bank', label: language === 'or' ? '🏦 ବ୍ୟାଙ୍କ ଛୁଟି' : language === 'hi' ? '🏦 बैंक अवकाश' : '🏦 Bank Holidays', count: monthFilterCounts.bank }
                  ].map(pill => (
                    <button
                      key={pill.id}
                      type="button"
                      onClick={() => setGridFilter(pill.id as typeof gridFilter)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition-colors border flex items-center gap-1.5 shrink-0 touch-manipulation active:scale-95 ${
                        gridFilter === pill.id
                          ? 'bg-gradient-to-r from-amber-400 via-amber-500 to-yellow-500 text-slate-950 border-amber-200 font-black'
                          : 'bg-[#060a17] text-slate-200 border-slate-700/80 hover:text-white hover:border-amber-500/50'
                      }`}
                    >
                      <span>{pill.label}</span>
                      {pill.count > 0 && pill.id !== 'all' && (
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono font-bold ${
                          gridFilter === pill.id ? 'bg-black/25 text-slate-950' : 'bg-white/10 text-amber-300'
                        }`}>
                          {formatNumber(pill.count)}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => filterPillsRef.current?.scrollBy({ left: 180, behavior: 'smooth' })}
                  aria-label={language === 'or' ? 'ଫିଲ୍ଟର୍ ଡାହାଣକୁ ସ୍କ୍ରୋଲ୍ କରନ୍ତୁ' : language === 'hi' ? 'फ़िल्टर दाएँ स्क्रॉल करें' : 'Scroll filters right'}
                  className="hidden sm:flex items-center justify-center w-7 h-7 rounded-xl bg-[#060a17] border border-amber-500/30 text-amber-300 hover:bg-amber-500 hover:text-slate-950 transition-colors shrink-0 cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* CALENDAR VIEW: CRYSTAL-CLEAR 7-COLUMN GRID OR FULL-TEXT AGENDA LIST (Mobile Quick Day Summary placed directly BELOW grid so tapping a date updates right beneath user's thumb!) */}
            {monthLayoutMode === 'list' ? (
              <div data-testid="monthly-agenda-list" className="space-y-2 max-h-[780px] overflow-y-auto pr-1 cosmic-scrollbar">
                {monthDays
                  .filter((d) => (gridFilter === 'all' && !gridSearchQuery) || isDayMatchingFilter(d))
                  .map((dayInfo) => {
                    const day = dayInfo.dayOfMonth;
                    const isSelected = selectedDay === day;
                    const isToday =
                      today.getDate() === day &&
                      today.getMonth() === currentMonth &&
                      today.getFullYear() === currentYear;
                    const isTodayPostSunrise =
                      isToday && liveIstClockMinutes >= (parseAmPmClockTime(dayInfo.panjika.sunrise)?.total ?? 360);
                    const cellPanjika = isTodayPostSunrise ? liveNowPanjika : dayInfo.panjika;
                    const hasCellTransitioned =
                      isTodayPostSunrise && liveNowPanjika.tithi.nameKey !== dayInfo.panjika.tithi.nameKey;
                    const fullTithiStr = tTithiFromKey(cellPanjika.tithi.nameKey);
                    const nextTithiShort = !hasCellTransitioned && dayInfo.isEarlyTithiChange && dayInfo.tithiTiming?.nextTithiKey
                      ? (tTithiFromKey(dayInfo.tithiTiming.nextTithiKey).split(' ').pop() || '')
                      : '';
                    const primaryFest = dayInfo.festivals[0];
                    const beshaLabel = isOdishaState && dayInfo.jagannathBesha
                      ? dayInfo.jagannathBesha[language === 'or' ? 'or' : language === 'hi' ? 'hi' : 'en']
                      : '';
                    const festLabel = primaryFest
                      ? primaryFest[language === 'or' ? 'nameOr' : language === 'hi' ? 'nameHi' : 'nameEn']
                      : '';

                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => handleSelectCalendarDay(day)}
                        className={`w-full p-3 sm:p-3.5 rounded-2xl border text-left transition-colors cursor-pointer flex items-start gap-3 ${
                          isSelected
                            ? 'bg-[#1a1830] border-amber-400 ring-1 ring-amber-400/70'
                            : isToday
                            ? 'bg-[#0a1f32] border-cyan-400/80'
                            : 'bg-[#0e162b] border-slate-700/70 hover:border-amber-400/50 hover:bg-[#131f3b]'
                        }`}
                      >
                        {/* Date Pillar */}
                        <div className="w-14 sm:w-16 shrink-0 flex flex-col items-center justify-center py-1.5 px-1 rounded-xl bg-[#070c1a] border border-slate-700/70">
                          <span className={`text-lg sm:text-xl font-black leading-none ${
                            isSelected ? 'text-amber-300' : isToday ? 'text-cyan-300' : 'text-white'
                          }`}>
                            {formatNumber(day)}
                          </span>
                          <span className="text-[10.5px] font-bold text-slate-300 mt-1">
                            {WEEKDAY_NAMES[language][dayInfo.weekdayIdx]}
                          </span>
                          <span className="text-[10px] font-extrabold text-amber-300 mt-0.5">
                            {isOdishaState
                              ? `${formatNumber(dayInfo.odiaSolarDay)}${language === 'or' ? ' ତା' : ''}`
                              : dayInfo.regionalCalendar.isSolarPrimary
                              ? dayInfo.regionalCalendar.compactCellBadge[language]
                              : getCompactPakshaTithiCode(dayInfo, language, formatNumber)}
                          </span>
                        </div>

                        {/* Full Readable Details (Zero Truncation!) */}
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <FastMoonPhaseGlyph moonPhase={cellPanjika.moonPhase} isShukla={cellPanjika.tithi.paksha === 'Shukla'} size={15} />
                              <span className="text-sm font-extrabold text-white">{fullTithiStr}</span>
                              {nextTithiShort && (
                                <span className="text-xs font-semibold text-amber-300">→ {nextTithiShort}</span>
                              )}
                            </div>
                            {isToday && (
                              <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-200 border border-cyan-400/50">
                                {language === 'or' ? 'ଆଜି' : language === 'hi' ? 'आज' : 'TODAY'}
                              </span>
                            )}
                          </div>

                          <div className="text-xs text-slate-300 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                            <span>
                              ✦ {tNakshatra(dayInfo.panjika.nakshatra.nameKey)}
                            </span>
                            <span className="text-amber-200/90">
                              {isOdishaState ? (
                                <>☀️ {dayInfo.odiaSolarMonth[language === 'or' ? 'nameOr' : language === 'hi' ? 'nameHi' : 'nameEn']} {formatNumber(dayInfo.odiaSolarDay)}</>
                              ) : dayInfo.regionalCalendar.isSolarPrimary ? (
                                <>☀️ {dayInfo.regionalCalendar.fullDateLine[language]}</>
                              ) : (
                                <>🌙 {dayInfo.lunarMonthName[language]}</>
                              )}
                            </span>
                            <span className="text-slate-400 font-mono text-[11px]">
                              🌅 {formatTime(dayInfo.panjika.sunrise)}
                            </span>
                          </div>

                          {(beshaLabel || festLabel || dayInfo.isSankranti || dayInfo.isEkadashi) && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {beshaLabel && (
                                <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-purple-950/90 text-purple-100 border border-purple-400/45">
                                  👑 {beshaLabel}
                                </span>
                              )}
                              {festLabel && (
                                <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-amber-500/20 text-amber-100 border border-amber-400/45">
                                  {primaryFest.isGovernmentHoliday ? '🚩' : '🪔'} {festLabel}
                                </span>
                              )}
                              {dayInfo.isSankranti && !festLabel && (
                                <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-orange-500/20 text-orange-100 border border-orange-400/45">
                                  ☀️ {language === 'or' ? 'ସଂକ୍ରାନ୍ତି' : language === 'hi' ? 'संक्रांति' : 'Sankranti'}
                                </span>
                              )}
                              {dayInfo.isEkadashi && (
                                <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-emerald-500/20 text-emerald-100 border border-emerald-400/45">
                                  🌿 {language === 'or' ? 'ଏକାଦଶୀ' : language === 'hi' ? 'एकादशी' : 'Ekadashi'}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
              </div>
            ) : (
            <>
            {/* Crisp Royal Weekday Headers */}
            <div className="grid grid-cols-7 gap-1 md:gap-2 text-center mb-1.5 md:mb-2.5 border-b border-slate-700/70 pb-1.5 md:pb-2">
              {WEEKDAY_NAMES[language].map((w, idx) => (
                <div
                  key={idx}
                  className={`py-1.5 md:py-2 px-0.5 rounded-lg md:rounded-xl text-center font-extrabold text-[9.5px] sm:text-[11px] md:text-xs tracking-wide truncate ${
                    idx === 0
                      ? 'bg-rose-950/60 text-rose-200 border border-rose-500/40'
                      : idx === 1
                      ? 'bg-sky-950/50 text-sky-200 border border-sky-500/35'
                      : idx === 4
                      ? 'bg-amber-950/50 text-amber-200 border border-amber-500/35'
                      : 'bg-[#101830] text-slate-200 border border-slate-700/60'
                  }`}
                >
                  {w}
                </div>
              ))}
            </div>

            {/* Crystal-Clear Day Cells Grid (Dedicated Date-Only Phone Tile + Full Desktop Almanac Cell!) */}
            <div data-testid="monthly-calendar-grid" className="grid grid-cols-7 gap-1 md:gap-2">
              {/* Empty leading cells for month offset */}
              {Array.from({ length: firstDayWeekday }).map((_, i) => (
                <div
                  key={`empty-${i}`}
                  className="min-h-[48px] md:min-h-[124px] rounded-xl md:rounded-2xl bg-[#070b18]/60 border border-slate-800/40 border-dashed"
                />
              ))}

              {/* Day Cells */}
              {monthDays.map((dayInfo) => {
                const day = dayInfo.dayOfMonth;
                const isSelected = selectedDay === day;
                const isToday =
                  today.getDate() === day &&
                  today.getMonth() === currentMonth &&
                  today.getFullYear() === currentYear;

                const primaryFest = dayInfo.festivals[0];
                const isMatching = isDayMatchingFilter(dayInfo);
                const isTodayPostSunrise =
                  isToday && liveIstClockMinutes >= (parseAmPmClockTime(dayInfo.panjika.sunrise)?.total ?? 360);
                const cellPanjika = isTodayPostSunrise ? liveNowPanjika : dayInfo.panjika;
                const hasCellTransitioned =
                  isTodayPostSunrise && liveNowPanjika.tithi.nameKey !== dayInfo.panjika.tithi.nameKey;
                const fullTithiStr = tTithiFromKey(cellPanjika.tithi.nameKey);
                const tithiShort = fullTithiStr.split(' ').pop() || fullTithiStr;
                const nextTithiShort =
                  !hasCellTransitioned && dayInfo.isEarlyTithiChange && dayInfo.tithiTiming?.nextTithiKey
                    ? (tTithiFromKey(dayInfo.tithiTiming.nextTithiKey).split(' ').pop() || '')
                    : '';

                const fullBeshaTitle = isOdishaState && dayInfo.jagannathBesha
                  ? dayInfo.jagannathBesha[language === 'or' ? 'or' : language === 'hi' ? 'hi' : 'en']
                  : '';
                const fullFestTitle = primaryFest
                  ? primaryFest[language === 'or' ? 'nameOr' : language === 'hi' ? 'nameHi' : 'nameEn']
                  : '';
                const compactBeshaTitle = getCompactCellLabel(fullBeshaTitle);
                const compactFestTitle = getCompactCellLabel(fullFestTitle);

                const mobileDots: string[] = [];
                if (dayInfo.isPurnima) mobileDots.push('bg-yellow-300');
                if (dayInfo.isAmavasya) mobileDots.push('bg-indigo-400');
                if (dayInfo.isEkadashi) mobileDots.push('bg-emerald-400');
                if (dayInfo.isSankranti) mobileDots.push('bg-orange-400');
                if (isOdishaState && dayInfo.jagannathBesha) mobileDots.push('bg-purple-400');
                if (primaryFest) {
                  mobileDots.push(primaryFest.isGovernmentHoliday ? 'bg-rose-400' : 'bg-amber-400');
                } else if (dayInfo.isSecondOrFourthSaturday) {
                  mobileDots.push('bg-rose-400');
                }
                const visibleMobileDots = mobileDots.slice(0, 3);

                // Clean High-Contrast Architectural Cell Styling (Zero heavy shadows, Zero infinite GPU animations!)
                let cellStyle =
                  'bg-[#0e162c] border-slate-700/65 hover:border-amber-400/75 hover:bg-[#142040]';
                let topStripeClass = '';

                if (isSelected) {
                  cellStyle =
                    'bg-[#1e1a32] border-amber-400 ring-2 ring-amber-400/80 z-20';
                  topStripeClass = 'bg-amber-400';
                } else if (isToday) {
                  cellStyle =
                    'bg-[#0b2034] border-cyan-400 ring-1 ring-cyan-400/80 z-10';
                  topStripeClass = 'bg-cyan-400';
                } else if (!isMatching && (gridFilter !== 'all' || gridSearchQuery)) {
                  cellStyle = 'bg-[#080d1c] border-slate-800/50 opacity-30 hover:opacity-80';
                } else if (isMatching && (gridFilter !== 'all' || gridSearchQuery)) {
                  cellStyle = 'bg-[#0d2420] border-emerald-400/70 ring-1 ring-emerald-400/40';
                  topStripeClass = 'bg-emerald-400';
                } else if (dayInfo.isPurnima) {
                  cellStyle = 'bg-[#1c1824] border-amber-400/65 hover:border-amber-300';
                  topStripeClass = 'bg-amber-400';
                } else if (dayInfo.isAmavasya) {
                  cellStyle = 'bg-[#121633] border-indigo-400/65 hover:border-indigo-300';
                  topStripeClass = 'bg-indigo-400';
                } else if (dayInfo.isEkadashi) {
                  cellStyle = 'bg-[#0c2123] border-emerald-400/60 hover:border-emerald-300';
                  topStripeClass = 'bg-emerald-400';
                } else if (dayInfo.isSankranti) {
                  cellStyle = 'bg-[#21151d] border-orange-400/60 hover:border-orange-300';
                  topStripeClass = 'bg-orange-400';
                } else if (isOdishaState && dayInfo.jagannathBesha) {
                  cellStyle = 'bg-[#1a1330] border-purple-400/55 hover:border-purple-300';
                  topStripeClass = 'bg-purple-400';
                } else if (dayInfo.weekdayIdx === 0) {
                  cellStyle = 'bg-[#161224] border-rose-500/35 hover:border-amber-400/70';
                }

                return (
                  <button
                    key={day}
                    id={`calendar-day-${day}`}
                    type="button"
                    onClick={() => handleSelectCalendarDay(day)}
                    className={`min-h-[48px] md:min-h-[124px] p-1 md:p-2 rounded-xl md:rounded-2xl border flex flex-col justify-between text-left transition-colors duration-150 relative overflow-hidden cursor-pointer touch-manipulation active:scale-[0.98] ${cellStyle}`}
                  >
                    {topStripeClass && (
                      <div className={`absolute top-0 left-0 right-0 h-[3px] ${topStripeClass}`} />
                    )}

                    {/* ── MOBILE PHONE LAYOUT (< 768px): Pure Crisp Date Number + Clean Color Dots Only! ── */}
                    <div
                      data-testid={`mobile-cell-date-only-${day}`}
                      className="md:hidden flex flex-col items-center justify-center w-full h-full py-0.5 gap-1"
                    >
                      <span
                        className={`w-7 h-7 rounded-full flex items-center justify-center text-[15px] font-black leading-none transition-transform ${
                          isSelected
                            ? 'bg-gradient-to-br from-amber-300 to-amber-500 text-slate-950 shadow-[0_0_12px_rgba(251,191,36,0.55)]'
                            : isToday
                            ? 'bg-cyan-500/25 text-cyan-200 ring-1 ring-cyan-400/80'
                            : dayInfo.weekdayIdx === 0
                            ? 'text-rose-200'
                            : 'text-white'
                        }`}
                      >
                        {formatNumber(day)}
                      </span>

                      <div className="flex items-center justify-center gap-[3px] h-1.5">
                        {visibleMobileDots.map((dotClass, dotIdx) => (
                          <span key={dotIdx} className={`w-1.5 h-1.5 rounded-full ${dotClass}`} />
                        ))}
                      </div>
                    </div>

                    {/* ── TABLET & DESKTOP LAYOUT (>= 768px): Breathable Luxury Almanac Cell — Tithi & Parba-Parbani! ── */}
                    <div className="hidden md:flex flex-col justify-between w-full h-full gap-1.5">
                      {/* Row 1: Non-Colliding Date Header */}
                      <div className="flex items-start justify-between gap-1 w-full">
                        <div className="flex flex-col items-start min-w-0">
                          <span className={`text-[18px] font-black tracking-tight leading-none ${
                            isSelected ? 'text-amber-300' : isToday ? 'text-cyan-200' : dayInfo.weekdayIdx === 0 ? 'text-rose-200' : 'text-white'
                          }`}>
                            {formatNumber(day)}
                          </span>
                          {isToday && (
                            <span className="mt-1 inline-flex items-center gap-1 text-[9px] font-black px-1.5 py-0.5 rounded-md bg-cyan-500/25 border border-cyan-400/55 text-cyan-200 leading-none">
                              <span className="w-1.5 h-1.5 rounded-full bg-cyan-300" />
                              {language === 'or' ? 'ଆଜି' : language === 'hi' ? 'आज' : 'TODAY'}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <span
                            title={
                              isOdishaState
                                ? language === 'or'
                                  ? `ଓଡ଼ିଆ ସୌର ${dayInfo.odiaSolarMonth.nameOr} ${formatNumber(dayInfo.odiaSolarDay)} ତାରିଖ`
                                  : language === 'hi'
                                  ? `ओड़िया सौर ${dayInfo.odiaSolarMonth.nameHi} ${formatNumber(dayInfo.odiaSolarDay)}`
                                  : `Odia Solar ${dayInfo.odiaSolarMonth.nameEn} ${dayInfo.odiaSolarDay}`
                                : dayInfo.regionalCalendar.isSolarPrimary
                                ? `${dayInfo.regionalCalendar.fullDateLine[language]} • ${dayInfo.lunarMonthName[language]}`
                                : `${dayInfo.lunarMonthName[language]} • ${dayInfo.regionalCalendar.primaryEra[language]}`
                            }
                            className="inline-flex items-center text-[11px] font-extrabold px-1.5 py-0.5 rounded-md bg-amber-500/18 border border-amber-400/35 text-amber-200 font-mono leading-none max-w-[110px] truncate"
                          >
                            {isOdishaState ? (
                              <>
                                {formatNumber(dayInfo.odiaSolarDay)}
                                {language === 'or' && <span className="text-[9.5px] ml-0.5 text-amber-300/90">ତା</span>}
                              </>
                            ) : (
                              getNonOdishaPrimaryBadge(dayInfo, language)
                            )}
                          </span>
                          <span title={fullTithiStr} className="inline-flex items-center shrink-0">
                            <FastMoonPhaseGlyph
                              moonPhase={cellPanjika.moonPhase}
                              isShukla={cellPanjika.tithi.paksha === 'Shukla'}
                              size={14}
                            />
                          </span>
                        </div>
                      </div>

                      {/* Row 2: Crisp Bright Tithi & Clear Transition */}
                      <div
                        title={
                          (language === 'or'
                            ? dayInfo.tithiTiming?.durationStrOr
                            : language === 'hi'
                            ? dayInfo.tithiTiming?.durationStrHi
                            : dayInfo.tithiTiming?.durationStrEn) || fullTithiStr
                        }
                        className="w-full space-y-0.5"
                      >
                        <div className="flex items-center gap-1.5 w-full">
                          <span className={`text-[9.5px] px-1 py-0.5 rounded font-extrabold leading-none shrink-0 ${
                            cellPanjika.tithi.paksha === 'Shukla'
                              ? 'bg-amber-400/20 text-amber-200 border border-amber-400/35'
                              : 'bg-sky-400/20 text-sky-200 border border-sky-400/35'
                          }`}>
                            {cellPanjika.tithi.paksha === 'Shukla'
                              ? (language === 'or' ? 'ଶୁ' : language === 'hi' ? 'शु' : 'S')
                              : (language === 'or' ? 'କୃ' : language === 'hi' ? 'कृ' : 'K')}
                          </span>
                          <span className="text-[12px] font-bold text-white leading-snug break-words">
                            {tithiShort}
                          </span>
                        </div>
                        {nextTithiShort && (
                          <div className="text-[10.5px] text-amber-300/95 font-semibold leading-tight pl-0.5">
                            → {nextTithiShort}
                          </div>
                        )}
                      </div>

                      {/* Row 3: Crystal-Clear Unclipped Event / Besha / Vrata Chip */}
                      <div className="w-full min-h-[24px] flex items-end">
                        {isOdishaState && dayInfo.jagannathBesha ? (
                          <div
                            title={fullBeshaTitle}
                            className="w-full text-[10.5px] bg-purple-950/90 text-purple-100 border border-purple-400/50 px-1.5 py-1 rounded-lg font-bold flex items-start gap-1 leading-[1.25]"
                          >
                            <span className="shrink-0 text-[10px]">👑</span>
                            <span className="line-clamp-2 break-words">{compactBeshaTitle}</span>
                          </div>
                        ) : primaryFest ? (
                          <div
                            title={fullFestTitle}
                            className={`w-full text-[10.5px] px-1.5 py-1 rounded-lg font-bold flex items-start justify-between gap-1 leading-[1.25] border ${
                              primaryFest.isGovernmentHoliday
                                ? 'bg-rose-950/75 text-rose-100 border-rose-400/50'
                                : 'bg-amber-950/75 text-amber-100 border-amber-400/50'
                            }`}
                          >
                            <span className="flex items-start gap-1 min-w-0">
                              <span className="shrink-0 text-[10px]">{primaryFest.isGovernmentHoliday ? '🚩' : '🪔'}</span>
                              <span className="line-clamp-2 break-words">{compactFestTitle}</span>
                            </span>
                            {dayInfo.festivals.length > 1 && (
                              <span className="text-[9px] px-1 py-0.5 rounded bg-amber-400/25 text-amber-200 shrink-0 font-mono leading-none">
                                +{formatNumber(dayInfo.festivals.length - 1)}
                              </span>
                            )}
                          </div>
                        ) : dayInfo.isSankranti ? (
                          <div className="w-full text-[10.5px] bg-orange-950/75 text-orange-100 border border-orange-400/45 px-1.5 py-1 rounded-lg font-bold flex items-center gap-1 leading-tight">
                            <span className="shrink-0">☀️</span>
                            <span className="truncate">{language === 'or' ? 'ସଂକ୍ରାନ୍ତି' : language === 'hi' ? 'संक्रांति' : 'Sankranti'}</span>
                          </div>
                        ) : dayInfo.isEkadashi ? (
                          <div className="w-full text-[10.5px] bg-emerald-950/75 text-emerald-100 border border-emerald-400/45 px-1.5 py-1 rounded-lg font-bold flex items-center gap-1 leading-tight">
                            <span className="shrink-0">🌿</span>
                            <span className="truncate">{language === 'or' ? 'ଏକାଦଶୀ' : language === 'hi' ? 'एकादशी' : 'Ekadashi'}</span>
                          </div>
                        ) : dayInfo.isPurnima ? (
                          <div className="w-full text-[10.5px] bg-amber-950/75 text-amber-100 border border-amber-400/45 px-1.5 py-1 rounded-lg font-bold flex items-center gap-1 leading-tight">
                            <span className="shrink-0">🌕</span>
                            <span className="truncate">{language === 'or' ? 'ପୂର୍ଣ୍ଣିମା' : language === 'hi' ? 'पूर्णिमा' : 'Purnima'}</span>
                          </div>
                        ) : dayInfo.isAmavasya ? (
                          <div className="w-full text-[10.5px] bg-indigo-950/80 text-indigo-100 border border-indigo-400/45 px-1.5 py-1 rounded-lg font-bold flex items-center gap-1 leading-tight">
                            <span className="shrink-0">🌑</span>
                            <span className="truncate">{language === 'or' ? 'ଅମାବାସ୍ୟା' : language === 'hi' ? 'अमावस्या' : 'Amavasya'}</span>
                          </div>
                        ) : dayInfo.isSecondOrFourthSaturday ? (
                          <div className="w-full text-[10px] bg-rose-950/60 text-rose-200 border border-rose-400/40 px-1.5 py-1 rounded-lg font-bold flex items-center gap-1 leading-tight">
                            <span className="shrink-0">🏦</span>
                            <span className="truncate">{language === 'or' ? 'ବ୍ୟାଙ୍କ ଛୁଟି' : language === 'hi' ? 'बैंक अवकाश' : 'Bank Holiday'}</span>
                          </div>
                        ) : (
                          <div className="h-4 w-full" />
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
            </>
            )}

            {/* Bottom 3D Legend */}
            <div className="mt-4 pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-400">
              <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]" />
                  <span>{language === 'or' ? 'ଏକାଦଶୀ' : language === 'hi' ? 'एकादशी' : 'Ekadashi'}</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-300 shadow-[0_0_8px_rgba(252,211,77,0.8)]" />
                  <span>{language === 'or' ? 'ପୂର୍ଣ୍ଣିମା' : language === 'hi' ? 'पूर्णिमा' : 'Purnima'}</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-indigo-400 shadow-[0_0_8px_rgba(129,140,248,0.75)]" />
                  <span>{language === 'or' ? 'ଅମାବାସ୍ୟା' : language === 'hi' ? 'अमावस्या' : 'Amavasya'}</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.75)]" />
                  <span>{language === 'or' ? 'ସଂକ୍ରାନ୍ତି' : language === 'hi' ? 'संक्रांति' : 'Sankranti'}</span>
                </span>
                {isOdishaState && (
                  <span className="flex items-center gap-1.5">
                    <span>👑</span>
                    <span>{language === 'or' ? 'ବେଶ' : language === 'hi' ? 'वेश' : 'Besha'}</span>
                  </span>
                )}
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.75)]" />
                  <span>{language === 'or' ? 'ଛୁଟି' : language === 'hi' ? 'अवकाश' : 'Holiday'}</span>
                </span>
              </div>
              <span className="text-amber-300/90 text-[10px] sm:text-[11px] flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/25 font-medium">
                <span>📜</span>
                <span>
                  {isOdishaState && !isPanIndiaEdition
                    ? language === 'or'
                      ? `${selectedPanjika.nameOr} ଓ ଶ୍ରୀମନ୍ଦିର ଗଣନା`
                      : language === 'hi'
                      ? `${selectedPanjika.nameHi} एवं श्रीमंदिर गणना`
                      : `${selectedPanjika.nameEn} & Srimandir`
                    : language === 'or'
                    ? `${selectedPanjika.nameOr} • ${selectedStateLabel.or}`
                    : language === 'hi'
                    ? `${selectedPanjika.nameHi} • ${selectedStateLabel.hi}`
                    : `${selectedPanjika.nameEn} • ${selectedStateLabel.en}`}
                </span>
              </span>
            </div>

            {/* MOBILE-FIRST QUICK DAY SUMMARY CARD (Directly BELOW calendar grid so tapping any date updates visibly right under your thumb!) */}
            <div
              id="mobile-quick-day-summary"
              data-testid="mobile-quick-day-summary"
              className="lg:hidden mt-3.5 p-3.5 rounded-2xl bg-[#0d162c] border border-amber-500/45 shadow-lg space-y-2.5"
            >
              <div className="md:hidden flex items-center justify-between gap-2 text-[10px] font-bold text-amber-200/90 bg-amber-500/10 border border-amber-400/25 px-2.5 py-1 rounded-lg">
                <span>
                  {language === 'or'
                    ? '👆 ଉପରେ ତାରିଖ ଛୁଇଁ ତିଥି, ପର୍ବ ଓ ମୁହୂର୍ତ୍ତ ଦେଖନ୍ତୁ'
                    : language === 'hi'
                      ? '👆 ऊपर तारीख़ पर टैप कर तिथि व पर्व देखें'
                      : '👆 Tap any date above to view Tithi & Festivals'}
                </span>
              </div>

              {/* Row 1: Selected Date & Vaara Header */}
              <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs font-black text-amber-300 font-mono">
                      {formatNumber(selectedDayInfo.dayOfMonth)} {GREGORIAN_MONTH_NAMES[language][currentMonth]} {formatNumber(currentYear)}
                    </span>
                    <span className="text-[10px] bg-amber-500/15 text-amber-300 font-bold px-1.5 py-0.5 rounded-md border border-amber-500/30">
                      {isOdishaState ? (
                        <>
                          {formatNumber(selectedDayInfo.odiaSolarDay)}{' '}
                          {selectedDayInfo.odiaSolarMonth[language === 'or' ? 'nameOr' : language === 'hi' ? 'nameHi' : 'nameEn']}
                          {language === 'or' ? ' ଦିବସ' : ''}
                        </>
                      ) : selectedDayInfo.regionalCalendar.isSolarPrimary ? (
                        selectedDayInfo.regionalCalendar.fullDateLine[language]
                      ) : (
                        selectedDayInfo.regionalCalendar.primaryEra[language]
                      )}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                    <span className="text-sm font-black text-white font-serif flex items-center gap-1.5">
                      <span>{tTithiFromKey(activeDayPanjika.tithi.nameKey)}</span>
                      <LunarSphereMini3D moonPhase={activeDayPanjika.moonPhase} isShukla={activeDayIsShukla} size={16} />
                    </span>
                    {hasLiveTithiTransitioned && (
                      <span className="text-[10px] font-bold text-indigo-200 bg-indigo-500/20 border border-indigo-400/35 px-1.5 py-0.5 rounded-full">
                        🌅 {language === 'or' ? 'ଉଦୟ:' : language === 'hi' ? 'उदय:' : 'Udaya:'} {tTithiFromKey(selectedDayInfo.panjika.tithi.nameKey).split(' ').pop()}
                      </span>
                    )}
                    <span className="text-[10px] text-slate-400">
                      ({selectedDayInfo.lunarMonthName[language === 'or' ? 'or' : language === 'hi' ? 'hi' : 'en']})
                    </span>
                  </div>
                </div>

                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-xs">
                    {tVaara(selectedDayInfo.panjika.vaara)}
                  </span>
                  <span className="text-[9px] text-cyan-300 font-mono flex items-center gap-0.5">
                    <MapPin className="w-2.5 h-2.5" />
                    <span>
                      {formatCityWithState(
                        selectedCity[language === 'or' ? 'nameOr' : language === 'hi' ? 'nameHi' : 'nameEn'],
                        selectedStateLabel[language]
                      )}
                    </span>
                  </span>
                </div>
              </div>

              {/* Row 2: Tithi Duration & Nakshatra */}
              <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] bg-white/5 p-2 rounded-xl border border-white/5">
                {selectedDayInfo.tithiTiming?.durationStrOr && (
                  <div className="flex items-center gap-1 text-amber-300 font-medium">
                    <Clock className="w-3 h-3 text-amber-400 shrink-0" />
                    <span>{language === 'or' ? selectedDayInfo.tithiTiming.durationStrOr : language === 'hi' ? selectedDayInfo.tithiTiming.durationStrHi : selectedDayInfo.tithiTiming.durationStrEn}</span>
                  </div>
                )}
                <div className="flex items-center gap-1 text-cyan-300 font-medium ml-auto">
                  <Compass className="w-3 h-3 text-cyan-400 shrink-0" />
                  <span>
                    {tNakshatra(activeDayPanjika.nakshatra.nameKey)} ({language === 'or' ? 'ପାଦ' : language === 'hi' ? 'पाद' : 'Pada'} {formatNumber(isSelectedToday ? activeDayPanjika.nakshatra.pada : (selectedDayInfo.nakshatraTiming?.pada || activeDayPanjika.nakshatra.pada))})
                  </span>
                </div>
              </div>

              {/* Row 3: Key Muhurtas & Sun Times Matrix */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[10px]">
                <div className={`p-1.5 rounded-lg border ${
                  selectedDayInfo.panjika.muhurtas.abhijit.isAuspicious !== false
                    ? 'bg-emerald-950/40 border-emerald-500/30 text-emerald-300'
                    : 'bg-amber-950/40 border-amber-500/35 text-amber-200'
                }`}>
                  <span className={`block text-[8.5px] font-bold ${
                    selectedDayInfo.panjika.muhurtas.abhijit.isAuspicious !== false ? 'text-emerald-400/80' : 'text-amber-300'
                  }`}>
                    {selectedDayInfo.panjika.muhurtas.abhijit.isAuspicious !== false
                      ? (language === 'or' ? '✨ ଅଭିଜିତ୍ ମୁହୂର୍ତ୍ତ' : language === 'hi' ? '✨ अभिजित मुहूर्त' : '✨ Abhijit')
                      : (language === 'or' ? '✨ ଅଭିଜିତ୍ ମୁହୂର୍ତ୍ତ (ତ୍ୟାଜ୍ୟ)' : language === 'hi' ? '✨ अभिजित (बुधवार वर्जित)' : '✨ Abhijit (Wed Avoided)')}
                  </span>
                  <span className="font-mono font-bold block">{formatTimeRange(selectedDayInfo.panjika.muhurtas.abhijit.start, selectedDayInfo.panjika.muhurtas.abhijit.end)}</span>
                </div>
                <div className="p-1.5 rounded-lg bg-rose-950/40 border border-rose-500/30 text-rose-300">
                  <span className="block text-[8.5px] text-rose-400/80 font-bold">
                    {language === 'or' ? '⚠️ ରାହୁ କାଳ (ବର୍ଜିତ)' : language === 'hi' ? '⚠️ राहु काल (वर्जित)' : '⚠️ Rahu Kaal'}
                  </span>
                  <span className="font-mono font-bold block">{formatTimeRange(selectedDayInfo.panjika.muhurtas.rahuKaal.start, selectedDayInfo.panjika.muhurtas.rahuKaal.end)}</span>
                </div>
                <div className="col-span-2 sm:col-span-1 p-1.5 rounded-lg bg-cosmic-950 border border-slate-800 text-slate-300">
                  <span className="block text-[8.5px] text-amber-400/80 font-bold">
                    {language === 'or' ? '🌅 ସୂର୍ଯ୍ୟୋଦୟ / ଅସ୍ତ' : language === 'hi' ? '🌅 सूर्योदय / अस्त' : '🌅 Sun R/S'}
                  </span>
                  <span className="font-mono font-bold block">{formatTime(selectedDayInfo.panjika.sunrise)} / {formatTime(selectedDayInfo.panjika.sunset)}</span>
                </div>
              </div>

              {/* Digashula & Full Non-Truncated Remedy */}
              {selectedDayInfo.digashula && (
                <div className="flex flex-col gap-0.5 text-[10px] px-2.5 py-1.5 rounded-lg bg-amber-950/35 border border-amber-500/25 text-amber-200">
                  <span>
                    🧭 {language === 'or' ? 'ଦିଗଶୂଳ:' : language === 'hi' ? 'दिशाशूल:' : 'Digashula:'}{' '}
                    <strong className="text-amber-300">
                      {language === 'or' ? selectedDayInfo.digashula.directionOr : language === 'hi' ? selectedDayInfo.digashula.directionHi : selectedDayInfo.digashula.directionEn}
                    </strong>
                  </span>
                  <span className="text-emerald-300 leading-snug">
                    {language === 'or' ? selectedDayInfo.digashula.remedyOr : language === 'hi' ? selectedDayInfo.digashula.remedyHi : selectedDayInfo.digashula.remedyEn}
                  </span>
                </div>
              )}

              {/* Festival or Besha Banner if active */}
              {isOdishaState && selectedDayInfo.jagannathBesha ? (
                <div className="text-[11px] p-2 rounded-xl bg-purple-950/80 border border-purple-500/40 text-purple-200 flex items-center justify-between gap-2">
                  <span className="font-bold flex items-center gap-1 min-w-0">
                    <span>👑</span>
                    <span className="leading-snug">
                      {language === 'or' ? 'ଶ୍ରୀମନ୍ଦିର ବେଶ: ' : language === 'hi' ? 'श्रीमंदिर वेश: ' : 'Srimandir Besha: '}
                      {selectedDayInfo.jagannathBesha[language === 'or' ? 'or' : language === 'hi' ? 'hi' : 'en']}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setViewMode('srimandir')}
                    className="text-[10px] text-purple-300 underline shrink-0 cursor-pointer"
                  >
                    {language === 'or' ? 'ଦେଖନ୍ତୁ →' : language === 'hi' ? 'देखें →' : 'View →'}
                  </button>
                </div>
              ) : selectedDayInfo.festivals.length > 0 ? (
                <div className="text-[11px] p-2 rounded-xl bg-gradient-to-r from-amber-500/20 to-rose-500/20 border border-amber-500/40 text-amber-200 flex items-center justify-between gap-2">
                  <span className="font-bold flex items-center gap-1 min-w-0">
                    <span>{selectedDayInfo.festivals[0].isGovernmentHoliday ? '🚩' : '🪔'}</span>
                    <span className="leading-snug">{selectedDayInfo.festivals[0][language === 'or' ? 'nameOr' : language === 'hi' ? 'nameHi' : 'nameEn']}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const f = selectedDayInfo.festivals[0];
                      downloadIcsEvent(
                        language === 'or' ? f.nameOr : language === 'hi' ? f.nameHi : f.nameEn,
                        selectedDayInfo.date,
                        language === 'or' ? f.descriptionOr : language === 'hi' ? (f.descriptionHi || f.descriptionEn) : f.descriptionEn
                      );
                    }}
                    className="text-[10px] text-cyan-300 hover:underline shrink-0 flex items-center gap-0.5 cursor-pointer"
                  >
                    <CalendarPlus className="w-3 h-3" />
                    <span>{language === 'or' ? 'କ୍ୟାଲେଣ୍ଡର' : language === 'hi' ? 'कैलेंडर' : 'Add'}</span>
                  </button>
                </div>
              ) : null}

              {selectedDayInfo.isBankHoliday && selectedDayInfo.bankHolidayReason && (
                <div className="text-[11px] px-2.5 py-1.5 rounded-xl bg-rose-950/55 border border-rose-500/40 text-rose-200 font-bold flex items-center gap-1.5">
                  <span>🏦</span>
                  <span>{selectedDayInfo.bankHolidayReason[language]}</span>
                </div>
              )}

              {/* 4 Quick Actions for Mobile (2x2 Royal 3D Matrix) */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleWhatsAppShare(selectedDayInfo)}
                  className="flex items-center gap-2 p-2 rounded-xl bg-gradient-to-br from-emerald-900/60 to-[#032e18] border border-emerald-500/40 text-emerald-300 text-xs font-bold active:scale-95 touch-manipulation cursor-pointer min-h-[44px] shadow-[0_6px_14px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.08)]"
                >
                  <div className="w-7 h-7 rounded-lg bg-emerald-500/20 flex items-center justify-center shrink-0">
                    <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
                  </div>
                  <div className="text-left min-w-0">
                    <span className="block font-black">{language === 'or' ? 'ହ୍ୱାଟ୍ସଆପ୍' : language === 'hi' ? 'व्हाट्सएप' : 'WhatsApp'}</span>
                    <span className="block text-[9px] text-emerald-400/80 font-medium">
                      {language === 'or' ? 'ପାଞ୍ଜି ସେୟାର୍' : language === 'hi' ? 'पंचांग साझा' : 'Share'}
                    </span>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => handleGoogleCalendarSync(selectedDayInfo)}
                  className="flex items-center gap-2 p-2 rounded-xl bg-gradient-to-br from-cyan-900/60 to-[#042838] border border-cyan-500/40 text-cyan-300 text-xs font-bold active:scale-95 touch-manipulation cursor-pointer min-h-[44px] shadow-[0_6px_14px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.08)]"
                >
                  <div className="w-7 h-7 rounded-lg bg-cyan-500/20 flex items-center justify-center shrink-0">
                    <CalendarPlus className="w-3.5 h-3.5 text-cyan-400" />
                  </div>
                  <div className="text-left min-w-0">
                    <span className="block font-black">
                      {language === 'or' ? 'କ୍ୟାଲେଣ୍ଡର' : language === 'hi' ? 'गूगल कैलेंडर' : 'Google Cal'}
                    </span>
                    <span className="block text-[9px] text-cyan-400/80 font-medium">
                      {language === 'or' ? 'ଇଭେଣ୍ଟ ସିଙ୍କ୍' : language === 'hi' ? 'इवेंट सिंक' : 'Sync Event'}
                    </span>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setIsPanjikaCompareOpen(true)}
                  className="flex items-center gap-2 p-2 rounded-xl bg-gradient-to-br from-amber-900/60 to-[#2e1d05] border border-amber-500/40 text-amber-300 text-xs font-bold active:scale-95 touch-manipulation cursor-pointer min-h-[44px] shadow-[0_6px_14px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.08)]"
                >
                  <div className="w-7 h-7 rounded-lg bg-amber-500/20 flex items-center justify-center shrink-0">
                    <Scale className="w-3.5 h-3.5 text-amber-400" />
                  </div>
                  <div className="text-left min-w-0">
                    <span className="block font-black">
                      {isOdishaState
                        ? language === 'or'
                          ? '୬ ପାଞ୍ଜି ତୁଳନା'
                          : language === 'hi'
                          ? '६ पंचांग तुलना'
                          : '6 Panjikas'
                        : language === 'or'
                        ? 'ପଞ୍ଚାଙ୍ଗ ତୁଳନା'
                        : language === 'hi'
                        ? 'पंचांग तुलना'
                        : 'Compare Panchangs'}
                    </span>
                    <span className="block text-[9px] text-amber-400/80 font-medium">
                      {language === 'or' ? 'ତୁଳନା ସାରଣୀ' : language === 'hi' ? 'तुलना तालिका' : 'Compare'}
                    </span>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('daily')}
                  className="flex items-center gap-2 p-2 rounded-xl bg-gradient-to-br from-amber-500/25 to-cosmic-950 border border-cosmic-gold/50 text-amber-300 text-xs font-bold active:scale-95 touch-manipulation cursor-pointer min-h-[44px] shadow-[0_6px_14px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.08)]"
                >
                  <div className="w-7 h-7 rounded-lg bg-amber-500/20 flex items-center justify-center shrink-0">
                    <BookOpen className="w-3.5 h-3.5 text-amber-400" />
                  </div>
                  <div className="text-left min-w-0">
                    <span className="block font-black">
                      {language === 'or' ? 'ଦୈନିକ ପତ୍ରିକା' : language === 'hi' ? 'दैनिक पत्रिका' : 'Daily Sheet'}
                    </span>
                    <span className="block text-[9px] text-amber-400/80 font-medium">
                      {language === 'or' ? 'ପୂର୍ଣ୍ଣ ପତ୍ରିକା' : language === 'hi' ? 'पूर्ण पत्रिका' : 'Full Sheet'}
                    </span>
                  </div>
                </button>
              </div>

              {/* Contextual 1-Tap Cross-Page Bridges for Selected Date */}
              <div className="grid grid-cols-3 gap-1.5 pt-1 border-t border-white/10">
                <button
                  type="button"
                  data-testid="calendar-bridge-jataka-mobile"
                  onClick={() => navigateToTab('jataka')}
                  className="px-2 py-2 rounded-xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-400/40 text-violet-200 text-[10.5px] font-bold text-center active:scale-95 cursor-pointer"
                >
                  🔮 {language === 'or' ? 'ସମ୍ପୂର୍ଣ୍ଣ କୁଣ୍ଡଳୀ' : language === 'hi' ? 'संपूर्ण कुण्डली' : 'Full Kundali'}
                </button>
                <button
                  type="button"
                  data-testid="calendar-bridge-mala-mobile"
                  onClick={() => navigateToTab('mala')}
                  className="px-2 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-200 text-[10.5px] font-bold text-center active:scale-95 cursor-pointer"
                >
                  🕉️ {language === 'or' ? '୧୦୮ ମନ୍ତ୍ର ଜପ' : language === 'hi' ? '१०८ मंत्र जप' : '108 Japa Mala'}
                </button>
                <button
                  type="button"
                  data-testid="calendar-bridge-milan-mobile"
                  onClick={() => navigateToTab('milan')}
                  className="px-2 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-rose-200 text-[10.5px] font-bold text-center active:scale-95 cursor-pointer"
                >
                  ❤️ {language === 'or' ? '୩୬-ଗୁଣ ମିଳନ' : language === 'hi' ? '३६-गुण मिलान' : '36-Guna Match'}
                </button>
              </div>

              {/* Deep Inspector Reveal Button */}
              <button
                type="button"
                onClick={() => {
                  if (isMobileViewport) {
                    handleMobileSectionSelect('day');
                  } else {
                    document.getElementById('day-inspector-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }
                }}
                className="w-full pt-1 text-center text-[10px] text-amber-400/80 hover:text-amber-300 font-semibold cursor-pointer flex items-center justify-center gap-1"
              >
                <span>
                  {language === 'or'
                    ? 'ସମ୍ପୂର୍ଣ୍ଣ ଜ୍ୟୋତିଷ ବିବରଣୀ ଓ ନବଗ୍ରହ ସ୍ଫୁଟ ଦେଖନ୍ତୁ'
                    : language === 'hi'
                    ? 'संपूर्ण ज्योतिष विवरण एवं नवग्रह स्फुट देखें'
                    : 'View Full Astrology & Navagraha Details'}
                </span>
                <span>↓</span>
              </button>
            </div>

            {/* Desktop Left Column: Print Studio Promo Strip & Advanced Daily Guidance */}
            {!isMobileViewport && printToolsStripNode}
            {!isMobileViewport && advancedGuidanceNode}
          </div>

          {/* MOBILE 4-CHAPTER SMART HUB STICKY STRIP — Direct child of full-height block container so position:sticky spans ALL 4 chapters! */}
          {isMobileViewport && (
            <>
              <div
                ref={mobileHubAnchorRef}
                style={{ scrollMarginTop: `${stickyHeaderHeight + 10}px` }}
                className="lg:hidden h-0 -mb-4"
                aria-hidden="true"
              />
              <CalendarMobileTabStrip
                activeSection={mobileHubSection}
                allMode={mobileAllMode}
                onSelectSection={handleMobileSectionSelect}
                onToggleAllMode={() => setMobileAllMode((v) => !v)}
                language={language}
                stickyTopPx={stickyHeaderHeight}
                festivalCount={upcomingMonthFestivals.length}
                formatNumber={formatNumber}
              />

              {/* Mobile Chapter 2: Festivals of the Month + Yearly/Muhurta Deep Shortcuts */}
              {(mobileHubSection === 'festivals' || mobileAllMode) && (
                <div className="lg:hidden space-y-3" data-testid="mobile-festivals-chapter">
                  {upcomingMonthFestivals.length > 0 ? (
                    <div className="bg-gradient-to-r from-[#070b1a] via-[#0e1c36] to-[#070b1a] border border-cosmic-gold/30 rounded-2xl p-3 shadow-xl space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xs font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          <span>
                            {language === 'or'
                              ? `ଏହି ମାସର ପର୍ବପର୍ବାଣି (${formatNumber(upcomingMonthFestivals.length)})`
                              : language === 'hi'
                              ? `इस माह के पर्व एवं त्योहार (${formatNumber(upcomingMonthFestivals.length)})`
                              : `Festivals in this Month (${upcomingMonthFestivals.length})`}
                          </span>
                        </h3>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {upcomingMonthFestivals.map((item, idx) => {
                          const isSelected = selectedDay === item.dayOfMonth;
                          const diff = item.daysDiff;
                          const badgeLabel =
                            diff === 0
                              ? (language === 'or' ? '🔥 ଆଜି' : language === 'hi' ? '🔥 आज' : '🔥 Today')
                              : diff === 1
                              ? (language === 'or' ? '⚡ କାଲି' : language === 'hi' ? '⚡ कल' : '⚡ Tomorrow')
                              : diff > 1 && diff <= 30
                              ? (language === 'or' ? `${formatNumber(diff)} ଦିନ ପରେ` : language === 'hi' ? `${formatNumber(diff)} दिन बाद` : `In ${diff} days`)
                              : diff < 0
                              ? (language === 'or' ? 'ଅତୀତ' : language === 'hi' ? 'बीता' : 'Past')
                              : '';
                          return (
                            <button
                              key={`m-fest-${item.dayOfMonth}-${idx}`}
                              type="button"
                              onClick={() => setSelectedDay(item.dayOfMonth)}
                              className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                                isSelected
                                  ? 'bg-amber-500/20 border-amber-400 ring-1 ring-amber-400/50'
                                  : 'bg-cosmic-950/75 border-slate-800 hover:border-amber-500/40'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 mb-1">
                                <span className="text-[10.5px] font-bold text-amber-300">
                                  {formatNumber(item.dayOfMonth)} {GREGORIAN_MONTH_NAMES[language][currentMonth]} • {tVaara(item.dayInfo.panjika.vaara)}
                                </span>
                                {badgeLabel && (
                                  <span className="text-[9.5px] px-1.5 py-0.5 rounded-full bg-white/10 text-amber-200 font-bold">
                                    {badgeLabel}
                                  </span>
                                )}
                              </div>
                              <div className="font-bold text-xs text-white leading-snug">
                                🚩 {item.festival[language === 'or' ? 'nameOr' : language === 'hi' ? 'nameHi' : 'nameEn']}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 rounded-2xl bg-cosmic-950/75 border border-slate-800 text-xs text-slate-300 text-center">
                      {language === 'or'
                        ? 'ଏହି ମାସରେ କୌଣସି ପ୍ରମୁଖ ପର୍ବ ତାଲିକାଭୁକ୍ତ ହୋଇନାହିଁ।'
                        : language === 'hi'
                        ? 'इस माह में कोई प्रमुख पर्व सूचीबद्ध नहीं है।'
                        : 'No major festivals listed for this month.'}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setViewMode('festivals')}
                      className="p-3 rounded-2xl bg-amber-500/15 border border-amber-400/40 text-amber-200 text-xs font-bold text-left cursor-pointer active:scale-95"
                    >
                      <div className="font-black">🎉 {t('view_festivals')}</div>
                      <div className="text-[10px] text-amber-300/80 mt-0.5">
                        {language === 'or' ? 'ସମ୍ପୂର୍ଣ୍ଣ ବର୍ଷର ପର୍ବ' : language === 'hi' ? 'संपूर्ण वर्ष के पर्व' : 'All Year Festivals'}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('muhurta')}
                      className="p-3 rounded-2xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 text-xs font-bold text-left cursor-pointer active:scale-95"
                    >
                      <div className="font-black">💍 {language === 'or' ? 'ଶୁଭ ମୁହୂର୍ତ୍ତ' : language === 'hi' ? 'शुभ मुहूर्त' : 'Shubha Muhurta'}</div>
                      <div className="text-[10px] text-emerald-300/80 mt-0.5">
                        {language === 'or' ? `${formatNumber(monthMuhurtas.length)} ଶୁଭ ଯୋଗ` : language === 'hi' ? `${formatNumber(monthMuhurtas.length)} शुभ योग` : `${monthMuhurtas.length} Muhurtas`}
                      </div>
                    </button>
                  </div>
                </div>
              )}

              {/* Mobile Chapter 4 Top: Print Studio & Quick Tools Strip */}
              {(mobileHubSection === 'studio' || mobileAllMode) && (
                <div className="lg:hidden">{printToolsStripNode}</div>
              )}

              {/* Mobile Chapter 3 Top: Advanced Daily Guidance */}
              {(mobileHubSection === 'guidance' || mobileAllMode) && (
                <div className="lg:hidden">{advancedGuidanceNode}</div>
              )}
            </>
          )}

          {/* Right: Selected Day Inspector & Traditional Almanac Panel (Zero backdrop-blur -> zero scroll lag) */}
          {(!isMobileViewport || mobileAllMode || mobileHubSection === 'day' || mobileHubSection === 'guidance') && (
          <div
            id="day-inspector-panel"
            style={{ scrollMarginTop: `${stickyHeaderHeight + 12}px` }}
            className="lg:col-span-4 bg-[#090e1f] border border-amber-500/40 rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-[0_18px_44px_rgba(0,0,0,0.65)] flex flex-col justify-between space-y-4 scroll-mt-32"
          >
            <div>
              {/* Day Header - Royal 3D Temple Masthead (Compact on Mobile focused Hub since Quick Day Summary already displays badges & actions!) */}
              <div className="border-b border-amber-500/25 pb-3.5 mb-3.5 space-y-2.5">
                {/* Top Badges Row */}
                {(!isMobileViewport || mobileAllMode) && (
                <div className="flex items-center justify-between gap-1.5 flex-wrap">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[11px] font-bold text-amber-300 bg-amber-500/15 border border-amber-500/35 px-2.5 py-0.5 rounded-lg flex items-center gap-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
                      <CalendarIcon className="w-3 h-3 text-amber-400" />
                      <span>{formatNumber(selectedDayInfo.dayOfMonth)} {GREGORIAN_MONTH_NAMES[language][currentMonth]} {formatNumber(currentYear)}</span>
                    </span>
                    <span className="text-[10px] font-bold text-amber-200 bg-gradient-to-r from-amber-500/20 to-amber-600/20 px-2 py-0.5 rounded-lg border border-amber-500/35 flex items-center gap-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
                      <span>{isOdishaState || selectedDayInfo.regionalCalendar.isSolarPrimary ? '☀️' : '🕰️'}</span>
                      <span>
                        {isOdishaState ? (
                          <>
                            {formatNumber(selectedDayInfo.odiaSolarDay)}{' '}
                            {selectedDayInfo.odiaSolarMonth[language === 'or' ? 'nameOr' : language === 'hi' ? 'nameHi' : 'nameEn']}
                            {language === 'or' ? ' ତା' : ''}
                          </>
                        ) : selectedDayInfo.regionalCalendar.isSolarPrimary ? (
                          selectedDayInfo.regionalCalendar.fullDateLine[language]
                        ) : (
                          selectedDayInfo.regionalCalendar.primaryEra[language]
                        )}
                      </span>
                    </span>
                    <span className="text-[10px] font-bold text-sky-300 bg-sky-500/15 px-2 py-0.5 rounded-lg border border-sky-500/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
                      {selectedDayInfo.lunarMonthName[language === 'or' ? 'or' : language === 'hi' ? 'hi' : 'en']}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[11px] bg-gradient-to-r from-amber-500/25 to-cosmic-gold/25 text-amber-300 border border-amber-400/40 px-2.5 py-0.5 rounded-full font-black shadow-xs">
                      {tVaara(selectedDayInfo.panjika.vaara)}
                    </span>
                    <button
                      type="button"
                      onClick={handleDetectGPS}
                      disabled={isLocatingGPS}
                      className="inline-flex items-center gap-1 text-[10px] text-cyan-300 hover:text-cyan-200 bg-cyan-950/70 px-2 py-0.5 rounded-lg border border-cyan-500/35 cursor-pointer touch-manipulation active:scale-95 shadow-xs"
                      title={
                        language === 'or'
                          ? 'GPS ମାଧ୍ୟମରେ ସ୍ଥାନ ବଦଳାନ୍ତୁ'
                          : language === 'hi'
                          ? 'GPS द्वारा स्थान बदलें'
                          : 'Detect GPS location'
                      }
                    >
                      <MapPin className="w-2.5 h-2.5 text-cyan-400" />
                      <span className="truncate max-w-[110px]">
                        {selectedCity[language === 'or' ? 'nameOr' : language === 'hi' ? 'nameHi' : 'nameEn']}
                      </span>
                    </button>
                  </div>
                </div>
                )}

                {/* Interactive 3D Celestial Tithi Orbital Stage */}
                <CelestialTithiOrbStage3D
                  dayInfo={selectedDayInfo}
                  livePanjika={liveTodayPanjika}
                  isToday={isSelectedToday}
                  language={language}
                  formatNumber={formatNumber}
                  tTithiFromKey={tTithiFromKey}
                />

                {/* Tithi Bhoga Ending / Continuity Timing */}
                {selectedDayInfo.tithiTiming?.durationStrOr && (
                  <div className="px-3 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200 font-semibold flex items-center gap-1.5 shadow-inner">
                    <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>
                      {language === 'or'
                        ? selectedDayInfo.tithiTiming.durationStrOr
                        : language === 'hi'
                        ? selectedDayInfo.tithiTiming.durationStrHi
                        : selectedDayInfo.tithiTiming.durationStrEn}
                    </span>
                  </div>
                )}

                {/* Digashula & Shastric Travel Remedy Banner (Zero Clipping) */}
                {selectedDayInfo.digashula && (
                  <div className="p-2.5 rounded-xl bg-gradient-to-r from-amber-950/45 via-amber-950/25 to-emerald-950/25 border border-amber-500/35 text-[11px] text-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
                    <span className="text-amber-300 font-bold flex items-center gap-1.5 shrink-0">
                      <Compass className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span>
                        {language === 'or' ? 'ଦିଗଶୂଳ:' : language === 'hi' ? 'दिशाशूल:' : 'Digashula:'}{' '}
                        {language === 'or'
                          ? selectedDayInfo.digashula.directionOr
                          : language === 'hi'
                          ? selectedDayInfo.digashula.directionHi
                          : selectedDayInfo.digashula.directionEn}
                      </span>
                    </span>
                    <span className="text-emerald-300 sm:text-right leading-snug">
                      {language === 'or'
                        ? selectedDayInfo.digashula.remedyOr
                        : language === 'hi'
                        ? selectedDayInfo.digashula.remedyHi
                        : selectedDayInfo.digashula.remedyEn}
                    </span>
                  </div>
                )}
              </div>

              {/* Royal 3D 4-Action Command Matrix & Cross-Page Deep Bridges (Desktop / Mobile Show-All only — avoids duplicating Quick Day Summary actions) */}
              {(!isMobileViewport || mobileAllMode) && (
              <>
              <div className="grid grid-cols-2 gap-2 sm:gap-2.5 mb-3.5">
                {/* WhatsApp Action */}
                <button
                  type="button"
                  onClick={() => handleWhatsAppShare(selectedDayInfo)}
                  className="group relative overflow-hidden flex items-center gap-2.5 p-2.5 sm:p-3 rounded-xl sm:rounded-2xl bg-gradient-to-br from-emerald-900/65 via-emerald-950/85 to-[#032e18]/95 hover:from-emerald-800/80 hover:to-emerald-900/90 border border-emerald-500/45 hover:border-emerald-400 text-emerald-300 transition-all duration-200 hover:-translate-y-0.5 shadow-[0_8px_18px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(167,243,208,0.16)] active:scale-95 touch-manipulation cursor-pointer min-h-[48px]"
                  title={
                    language === 'or'
                      ? 'WhatsApp ରେ ପାଞ୍ଜି ସେୟାର୍ କରନ୍ତୁ'
                      : language === 'hi'
                      ? 'WhatsApp पर पंचांग साझा करें'
                      : 'Share on WhatsApp'
                  }
                >
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform shadow-xs">
                    <MessageCircle className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div className="text-left min-w-0 flex-1">
                    <div className="text-xs font-black text-emerald-200 truncate whitespace-nowrap">
                      {language === 'or' ? 'ହ୍ୱାଟ୍ସଆପ୍' : language === 'hi' ? 'व्हाट्सएप' : 'WhatsApp'}
                    </div>
                    <div className="text-[9.5px] text-emerald-400/85 font-medium truncate whitespace-nowrap">
                      {language === 'or' ? 'ପାଞ୍ଜି ସେୟାର୍' : language === 'hi' ? 'पंचांग साझा' : 'Share Almanac'}
                    </div>
                  </div>
                </button>

                {/* Google Calendar Action */}
                <button
                  type="button"
                  onClick={() => handleGoogleCalendarSync(selectedDayInfo)}
                  className="group relative overflow-hidden flex items-center gap-2.5 p-2.5 sm:p-3 rounded-xl sm:rounded-2xl bg-gradient-to-br from-cyan-900/65 via-cyan-950/85 to-[#042838]/95 hover:from-cyan-800/80 hover:to-cyan-900/90 border border-cyan-500/45 hover:border-cyan-400 text-cyan-300 transition-all duration-200 hover:-translate-y-0.5 shadow-[0_8px_18px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(165,243,252,0.16)] active:scale-95 touch-manipulation cursor-pointer min-h-[48px]"
                  title={
                    language === 'or'
                      ? 'Google Calendar ରେ ଯୋଡ଼ନ୍ତୁ'
                      : language === 'hi'
                      ? 'Google Calendar में जोड़ें'
                      : 'Add to Google Calendar'
                  }
                >
                  <div className="w-8 h-8 rounded-lg bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform shadow-xs">
                    <CalendarPlus className="w-4 h-4 text-cyan-400" />
                  </div>
                  <div className="text-left min-w-0 flex-1">
                    <div className="text-xs font-black text-cyan-200 truncate whitespace-nowrap">
                      {language === 'or' ? 'ଗୁଗୁଲ୍ କ୍ୟାଲେଣ୍ଡର' : language === 'hi' ? 'गूगल कैलेंडर' : 'Google Cal'}
                    </div>
                    <div className="text-[9.5px] text-cyan-400/85 font-medium truncate whitespace-nowrap">
                      {language === 'or' ? 'କ୍ୟାଲେଣ୍ଡର ସିଙ୍କ୍' : language === 'hi' ? 'कैलेंडर सिंक' : 'Sync Event'}
                    </div>
                  </div>
                </button>

                {/* Panchang Comparison Action */}
                <button
                  type="button"
                  onClick={() => setIsPanjikaCompareOpen(true)}
                  className="group relative overflow-hidden flex items-center gap-2.5 p-2.5 sm:p-3 rounded-xl sm:rounded-2xl bg-gradient-to-br from-amber-900/65 via-amber-950/85 to-[#2e1d05]/95 hover:from-amber-800/80 hover:to-amber-900/90 border border-amber-500/45 hover:border-amber-400 text-amber-300 transition-all duration-200 hover:-translate-y-0.5 shadow-[0_8px_18px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(253,230,138,0.16)] active:scale-95 touch-manipulation cursor-pointer min-h-[48px]"
                  title={
                    isOdishaState
                      ? language === 'or'
                        ? '୬ଟି ମୁଖ୍ୟ ପାଞ୍ଜିକା ତୁଳନା ସାରଣୀ'
                        : language === 'hi'
                        ? '६ प्रमुख पंचांग तुलना तालिका'
                        : 'Compare 6 Canonical Panjikas'
                      : language === 'or'
                      ? 'ପ୍ରମୁଖ ଭାରତୀୟ ପଞ୍ଚାଙ୍ଗ ତୁଳନା ସାରଣୀ'
                      : language === 'hi'
                      ? 'प्रमुख भारतीय पंचांग तुलना तालिका'
                      : 'Compare Classical Indian Panchang Systems'
                  }
                >
                  <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform shadow-xs">
                    <Scale className="w-4 h-4 text-amber-400" />
                  </div>
                  <div className="text-left min-w-0 flex-1">
                    <div className="text-xs font-black text-amber-200 truncate whitespace-nowrap">
                      {isOdishaState
                        ? language === 'or'
                          ? '୬ ପାଞ୍ଜି ତୁଳନା'
                          : language === 'hi'
                          ? '६ पंचांग तुलना'
                          : '6 Panjikas'
                        : language === 'or'
                        ? 'ପଞ୍ଚାଙ୍ଗ ତୁଳନା'
                        : language === 'hi'
                        ? 'पंचांग तुलना'
                        : 'Compare Panchangs'}
                    </div>
                    <div className="text-[9.5px] text-amber-400/85 font-medium truncate whitespace-nowrap">
                      {language === 'or' ? 'ମତଭେଦ ସାରଣୀ' : language === 'hi' ? 'तुलना देखें' : 'Compare All'}
                    </div>
                  </div>
                </button>

                {/* Daily Patrika Action */}
                <button
                  type="button"
                  onClick={() => setViewMode('daily')}
                  className="group relative overflow-hidden flex items-center gap-2.5 p-2.5 sm:p-3 rounded-xl sm:rounded-2xl bg-gradient-to-br from-amber-500/30 via-cosmic-950/90 to-amber-900/45 hover:from-amber-500/40 hover:to-amber-900/55 border border-cosmic-gold/55 hover:border-cosmic-gold text-amber-300 transition-all duration-200 hover:-translate-y-0.5 shadow-[0_8px_18px_rgba(245,158,11,0.18),inset_0_1px_0_rgba(253,230,138,0.2)] active:scale-95 touch-manipulation cursor-pointer min-h-[48px]"
                  title={
                    language === 'or'
                      ? 'ଦୈନିକ ପୂର୍ଣ୍ଣାଙ୍ଗ ପତ୍ରିକା ଖୋଲନ୍ତୁ'
                      : language === 'hi'
                      ? 'दैनिक पूर्ण पत्रिका खोलें'
                      : 'Open Daily Panjika Sheet'
                  }
                >
                  <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform shadow-xs">
                    <BookOpen className="w-4 h-4 text-amber-400" />
                  </div>
                  <div className="text-left min-w-0 flex-1">
                    <div className="text-xs font-black text-amber-200 truncate whitespace-nowrap">
                      {language === 'or' ? 'ଦୈନିକ ପତ୍ରିକା' : language === 'hi' ? 'दैनिक पत्रिका' : 'Daily Sheet'}
                    </div>
                    <div className="text-[9.5px] text-amber-400/85 font-medium truncate whitespace-nowrap">
                      {language === 'or' ? 'ପୂର୍ଣ୍ଣ ପତ୍ରିକା' : language === 'hi' ? 'पूर्ण विवरण' : 'Full Sheet'}
                    </div>
                  </div>
                </button>
              </div>

              {/* Contextual Cross-Page Deep Bridges (Kundali, 108 Japa Mala, 36-Guna Match) */}
              <div
                data-testid="calendar-inspector-bridges"
                className="grid grid-cols-3 gap-1.5 mb-3.5"
              >
                <button
                  type="button"
                  onClick={() => navigateToTab('jataka')}
                  className="px-2 py-2 rounded-xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-400/35 text-violet-200 text-[10.5px] font-bold text-center transition-all cursor-pointer active:scale-95"
                >
                  🔮 {language === 'or' ? 'ସମ୍ପୂର୍ଣ୍ଣ କୁଣ୍ଡଳୀ' : language === 'hi' ? 'संपूर्ण कुण्डली' : 'Full Kundali'}
                </button>
                <button
                  type="button"
                  onClick={() => navigateToTab('mala')}
                  className="px-2 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-amber-200 text-[10.5px] font-bold text-center transition-all cursor-pointer active:scale-95"
                >
                  🕉️ {selectedDayInfo.isEkadashi ||
                  selectedDayInfo.isPurnima ||
                  selectedDayInfo.isAmavasya ||
                  selectedDayInfo.isSankranti ||
                  selectedDayInfo.festivals.some(
                    (f) =>
                      f.type === 'vrata' ||
                      f.type === 'puja' ||
                      f.type === 'jatra' ||
                      f.type === 'sankranti' ||
                      (f.type === 'major' && !/constitution|republic|independence|gandhi|ambedkar|children|teachers|labour|may day/i.test(f.nameEn))
                  )
                    ? language === 'or' ? 'ବ୍ରତ ୧୦୮ ଜପ' : language === 'hi' ? 'व्रत १०८ जप' : 'Vrata 108 Japa'
                    : language === 'or' ? '୧୦୮ ମନ୍ତ୍ର ଜପ' : language === 'hi' ? '१०८ मंत्र जप' : '108 Japa Mala'}
                </button>
                <button
                  type="button"
                  onClick={() => navigateToTab('milan')}
                  className="px-2 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-rose-200 text-[10.5px] font-bold text-center transition-all cursor-pointer active:scale-95"
                >
                  ❤️ {language === 'or' ? '୩୬-ଗୁଣ ମିଳନ' : language === 'hi' ? '३६-गुण मिलान' : '36-Guna Match'}
                </button>
              </div>
              </>
              )}

              {selectedDayInfo.isBankHoliday && selectedDayInfo.bankHolidayReason && (
                <div className="mb-3 px-3 py-2 rounded-2xl bg-rose-950/55 border border-rose-500/45 text-rose-200 text-xs font-bold flex items-center gap-2">
                  <span>🏦</span>
                  <span>{selectedDayInfo.bankHolidayReason[language]}</span>
                </div>
              )}

              {/* Special Festival Card */}
              {selectedDayInfo.festivals.length > 0 && (
                <div className="mb-3 p-3 rounded-2xl bg-gradient-to-r from-amber-500/20 via-cosmic-gold/10 to-amber-500/20 border border-amber-500/40 shadow-[0_8px_20px_rgba(245,158,11,0.12),inset_0_1px_0_rgba(255,255,255,0.1)] space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                      <Award className="w-4 h-4 text-amber-400 shrink-0" />
                      <span>{selectedDayInfo.festivals[0][language === 'or' ? 'nameOr' : language === 'hi' ? 'nameHi' : 'nameEn']}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const f = selectedDayInfo.festivals[0];
                        downloadIcsEvent(
                          language === 'or' ? f.nameOr : language === 'hi' ? f.nameHi : f.nameEn,
                          selectedDayInfo.date,
                          language === 'or' ? f.descriptionOr : language === 'hi' ? (f.descriptionHi || f.descriptionEn) : f.descriptionEn
                        );
                      }}
                      className="inline-flex items-center gap-1 text-[10px] font-bold text-cyan-300 hover:text-cyan-200 cursor-pointer shrink-0"
                    >
                      <CalendarPlus className="w-3 h-3" />
                      <span>{t('add_to_calendar')}</span>
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-200 leading-relaxed">
                    {language === 'or'
                      ? selectedDayInfo.festivals[0].descriptionOr
                      : language === 'hi'
                      ? selectedDayInfo.festivals[0].descriptionHi || selectedDayInfo.festivals[0].descriptionEn
                      : selectedDayInfo.festivals[0].descriptionEn}
                  </p>
                </div>
              )}

              {/* Jagannath Besha Announcement (Odisha Only) */}
              {isOdishaState && selectedDayInfo.jagannathBesha && (
                <div className="mb-3 p-3 rounded-2xl bg-gradient-to-br from-purple-950/55 via-cosmic-950/90 to-fuchsia-950/40 border border-purple-500/45 text-purple-200 shadow-[0_8px_20px_rgba(168,85,247,0.15),inset_0_1px_0_rgba(255,255,255,0.1)]">
                  <span className="text-[10px] uppercase font-bold text-purple-300 tracking-wider flex items-center gap-1">
                    <span>👑</span>
                    <span>
                      {language === 'or' ? 'ଶ୍ରୀମନ୍ଦିର ବିଶେଷ ବେଶ' : language === 'hi' ? 'श्रीमंदिर विशेष वेश' : 'Srimandir Special Besha'}
                    </span>
                  </span>
                  <div className="font-bold text-sm text-purple-100 mt-0.5">
                    {selectedDayInfo.jagannathBesha[language === 'or' ? 'or' : language === 'hi' ? 'hi' : 'en']}
                  </div>
                  <p className="text-[11px] text-purple-300/90 mt-1 leading-relaxed">
                    {language === 'or'
                      ? selectedDayInfo.jagannathBesha.descriptionOr
                      : language === 'hi'
                      ? selectedDayInfo.jagannathBesha.descriptionHi || selectedDayInfo.jagannathBesha.en
                      : selectedDayInfo.jagannathBesha.descriptionEn || selectedDayInfo.jagannathBesha.en}
                  </p>
                </div>
              )}

              {/* Balanced 3D Segmented Inspector Tabs */}
              <div className="flex flex-wrap items-stretch gap-1.5 p-1.5 bg-cosmic-950/95 border border-slate-800/90 rounded-2xl mb-3 text-xs shadow-[inset_0_2px_8px_rgba(0,0,0,0.75)]">
                {[
                  { id: 'panchanga' as const, group: 'day' as const, icon: '🌙', or: 'ପଞ୍ଚାଙ୍ଗ', hi: 'पंचांग', en: 'Panchanga' },
                  { id: 'choghadiya' as const, group: 'day' as const, icon: '⏰', or: 'ଚୌଘଡ଼ିଆ ଓ ହୋରା', hi: 'चौघड़िया व होरा', en: 'Choghadiya & Hora' },
                  { id: 'lagna' as const, group: 'day' as const, icon: '🌅', or: 'ଲଗ୍ନ ଚକ୍ର', hi: 'लग्न चक्र', en: 'Lagna Chakra' },
                  { id: 'ghata' as const, group: 'guidance' as const, icon: '🛡️', or: 'ଘାତ ଚକ୍ର', hi: 'घात चक्र', en: 'Ghata Chakra' },
                  { id: 'sankalpa' as const, group: 'day' as const, icon: '📜', or: 'ପବିତ୍ର ସଙ୍କଳ୍ପ', hi: 'वैदिक संकल्प', en: 'Vedic Sankalpa' },
                  { id: 'astrology' as const, group: 'guidance' as const, icon: '🪐', or: 'ବିଧି ଓ ଶାସ୍ତ୍ର', hi: 'विधि व शास्त्र', en: 'Shastra Rules' },
                  { id: 'navagraha' as const, group: 'guidance' as const, icon: '⭐', or: 'ନବଗ୍ରହ ସ୍ଫୁଟ', hi: 'नवग्रह स्फुट', en: 'Navagraha' }
                ]
                .filter((tabItem) => !isMobileViewport || mobileAllMode || tabItem.group === mobileHubSection)
                .map((tabItem) => {
                  const active = inspectorTab === tabItem.id;
                  return (
                    <button
                      key={tabItem.id}
                      type="button"
                      onClick={() => setInspectorTab(tabItem.id)}
                      className={`flex-1 basis-[calc(33%-6px)] min-h-[36px] px-2.5 py-1.5 rounded-xl font-bold transition-all duration-200 text-center whitespace-nowrap cursor-pointer touch-manipulation active:scale-95 flex items-center justify-center gap-1 ${
                        active
                          ? 'bg-gradient-to-b from-amber-500/35 via-amber-500/20 to-amber-700/25 text-amber-200 border border-amber-400/65 shadow-[0_6px_16px_rgba(245,158,11,0.24),inset_0_1px_0_rgba(255,255,255,0.2)] font-black'
                          : 'bg-white/[0.02] text-slate-400 border border-transparent hover:text-slate-100 hover:bg-white/[0.05] hover:border-slate-700/60'
                      }`}
                    >
                      <span>{tabItem.icon}</span>
                      <span>{tabItem[language]}</span>
                    </button>
                  );
                })}
              </div>

              {/* TAB 1: ADVANCE PANCHANGA & AUTHENTIC BELAS */}
              {inspectorTab === 'panchanga' && (() => {
                const yogaMeta = YOGA_SHASTRIC_INFO[selectedDayInfo.panjika.yoga.nameKey];
                const yogaBadgeClass =
                  yogaMeta?.nature === 'shubh'
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                    : yogaMeta?.nature === 'ashubh'
                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                    : 'bg-sky-500/15 text-sky-300 border-sky-500/35';
                const isAbhijitActive = isTimeActiveNow(
                  selectedDayInfo.panjika.muhurtas.abhijit.start,
                  selectedDayInfo.panjika.muhurtas.abhijit.end,
                  isSelectedToday
                );
                const isRahuActive = isTimeActiveNow(
                  selectedDayInfo.panjika.muhurtas.rahuKaal.start,
                  selectedDayInfo.panjika.muhurtas.rahuKaal.end,
                  isSelectedToday
                );
                const amritaStr =
                  selectedDayInfo.advanceMuhurtas?.amritaBela[language] ||
                  (language === 'or'
                    ? selectedDayInfo.belas.amritaOr || selectedDayInfo.belas.amrita
                    : language === 'hi'
                    ? selectedDayInfo.belas.amritaHi || selectedDayInfo.belas.amrita
                    : selectedDayInfo.belas.amritaEn || selectedDayInfo.belas.amrita);
                const mahendraStr =
                  selectedDayInfo.advanceMuhurtas?.mahendraBela[language] ||
                  (language === 'or'
                    ? selectedDayInfo.belas.mahendraOr || selectedDayInfo.belas.mahendra
                    : language === 'hi'
                    ? selectedDayInfo.belas.mahendraHi || selectedDayInfo.belas.mahendra
                    : selectedDayInfo.belas.mahendraEn || selectedDayInfo.belas.mahendra);
                const kalaStr =
                  selectedDayInfo.advanceMuhurtas?.kalaBela[language] ||
                  (language === 'or'
                    ? selectedDayInfo.belas.kalaBelaOr || selectedDayInfo.belas.kalaBela
                    : language === 'hi'
                    ? selectedDayInfo.belas.kalaBelaHi || selectedDayInfo.belas.kalaBela
                    : selectedDayInfo.belas.kalaBelaEn || selectedDayInfo.belas.kalaBela);
                const varaStr =
                  selectedDayInfo.advanceMuhurtas?.varaBela[language] ||
                  (language === 'or'
                    ? selectedDayInfo.belas.varaBelaOr || selectedDayInfo.belas.varaBela
                    : language === 'hi'
                    ? selectedDayInfo.belas.varaBelaHi || selectedDayInfo.belas.varaBela
                    : selectedDayInfo.belas.varaBelaEn || selectedDayInfo.belas.varaBela);

                return (
                  <div className="space-y-3 text-xs text-slate-300 animate-in fade-in duration-200">
                    {/* 5 Core Limbs (Panchanga Angas) 3D Card */}
                    <div className="p-3.5 rounded-2xl bg-gradient-to-br from-cosmic-950/90 via-[#0d1527]/90 to-cosmic-950 border border-slate-700/70 space-y-2.5 shadow-[0_10px_24px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.08)]">
                      <div className="flex items-center justify-between border-b border-slate-800/80 pb-1.5 gap-2">
                        <span className="text-amber-300 font-bold text-xs flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                          <span>
                            {language === 'or'
                              ? 'ପଞ୍ଚାଙ୍ଗର ପଞ୍ଚ ମୁଖ୍ୟ ଅଙ୍ଗ'
                              : language === 'hi'
                              ? 'पंचांग के पाँच प्रमुख अंग'
                              : 'Five Core Limbs of Panchanga'}
                          </span>
                        </span>
                        <span className="text-[10px] text-amber-200/80 font-mono shrink-0 px-2 py-0.5 rounded-md bg-white/5 border border-white/10">
                          {formatNumber(selectedDayInfo.panjika.ayanamsa.toFixed(2))}°{' '}
                          {language === 'or' ? 'ଲାହିଡ଼ୀ' : language === 'hi' ? 'लाहिड़ी' : 'Lahiri'}
                        </span>
                      </div>

                      {/* Nakshatra Full Detail */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-[11px] p-2 rounded-xl bg-white/[0.03] border border-white/5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <Compass className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                          <span className="text-slate-400 font-medium">
                            {language === 'or' ? 'ନକ୍ଷତ୍ର:' : language === 'hi' ? 'नक्षत्र:' : 'Nakshatra:'}
                          </span>
                          <strong className="text-slate-100">{tNakshatra(activeDayPanjika.nakshatra.nameKey)}</strong>
                          <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 text-[9.5px] border border-amber-500/25 font-mono">
                            {language === 'or' ? 'ପାଦ' : language === 'hi' ? 'पाद' : 'Pada'}{' '}
                            {formatNumber(isSelectedToday ? activeDayPanjika.nakshatra.pada : (selectedDayInfo.nakshatraTiming?.pada || activeDayPanjika.nakshatra.pada))}
                          </span>
                        </div>
                        {selectedDayInfo.nakshatraTiming?.durationStrOr && (
                          <div className="text-[10.5px] text-cyan-300 sm:text-right font-medium">
                            {language === 'or'
                              ? selectedDayInfo.nakshatraTiming.durationStrOr
                              : language === 'hi'
                              ? selectedDayInfo.nakshatraTiming.durationStrHi
                              : selectedDayInfo.nakshatraTiming.durationStrEn}
                          </div>
                        )}
                      </div>

                      {/* Yoga & Karana 3D Split Tiles */}
                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] space-y-1">
                          <span className="text-slate-400 block text-[9.5px] font-medium">
                            {language === 'or' ? 'ଯୋଗ' : language === 'hi' ? 'योग' : 'Yoga'}
                          </span>
                          <span className="font-bold text-slate-100 block">{tYoga(activeDayPanjika.yoga.nameKey)}</span>
                          {yogaMeta && (
                            <span className={`inline-block text-[9px] px-1.5 py-0.5 rounded-full border font-semibold ${yogaBadgeClass}`}>
                              {language === 'or' ? yogaMeta.natureOr : language === 'hi' ? yogaMeta.natureHi : yogaMeta.natureEn}
                            </span>
                          )}
                        </div>
                        <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] space-y-1">
                          <span className="text-slate-400 block text-[9.5px] font-medium">
                            {language === 'or' ? 'କରଣ' : language === 'hi' ? 'करण' : 'Karana'}
                          </span>
                          <span className="font-bold text-slate-100 block">{tKarana(activeDayPanjika.karana.nameKey)}</span>
                          <span className="inline-block text-[9px] text-slate-400 font-medium">
                            {activeDayIsShukla
                              ? (language === 'or' ? 'ଶୁକ୍ଳପକ୍ଷ' : language === 'hi' ? 'शुक्ल पक्ष' : 'Shukla Paksha')
                              : (language === 'or' ? 'କୃଷ୍ଣପକ୍ଷ' : language === 'hi' ? 'कृष्ण पक्ष' : 'Krishna Paksha')}
                          </span>
                        </div>
                      </div>

                      {/* Sun Times, Moonrise, Dinamana & Ratrimana */}
                      <div className="p-2.5 rounded-xl bg-slate-900/65 border border-slate-800 space-y-1.5 text-[11px]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-400 flex items-center gap-1.5">
                            <Sun className="w-3.5 h-3.5 text-amber-400" />
                            <span>
                              {language === 'or'
                                ? 'ସୂର୍ଯ୍ୟୋଦୟ / ସୂର୍ଯ୍ୟାସ୍ତ:'
                                : language === 'hi'
                                ? 'सूर्योदय / सूर्यास्त:'
                                : 'Sunrise / Sunset:'}
                            </span>
                          </span>
                          <span className="font-bold text-slate-100 font-mono">
                            {formatTime(selectedDayInfo.panjika.sunrise)} / {formatTime(selectedDayInfo.panjika.sunset)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between border-t border-slate-800/60 pt-1">
                          <span className="text-slate-400 flex items-center gap-1.5">
                            <Moon className="w-3.5 h-3.5 text-cyan-400" />
                            <span>
                              {language === 'or' ? 'ଚନ୍ଦ୍ରୋଦୟ:' : language === 'hi' ? 'चंद्रोदय:' : 'Moonrise:'}
                            </span>
                          </span>
                          <span className="font-bold text-cyan-300 font-mono">
                            {selectedDayInfo.panjika.moonrise ? formatTime(selectedDayInfo.panjika.moonrise) : '—'}
                          </span>
                        </div>
                        {selectedDayInfo.dinamana && (
                          <div className="flex items-center justify-between border-t border-slate-800/60 pt-1 text-[10.5px]">
                            <span className="text-slate-400">
                              {language === 'or' ? 'ଦିନମାନ:' : language === 'hi' ? 'दिनमान:' : 'Day Span:'}
                            </span>
                            <span className="font-mono text-amber-300 font-bold">
                              {selectedDayInfo.dinamana[language === 'or' ? 'strOr' : language === 'hi' ? 'strHi' : 'strEn']}
                            </span>
                          </div>
                        )}
                        {selectedDayInfo.ratrimana && (
                          <div className="flex items-center justify-between border-t border-slate-800/60 pt-1 text-[10.5px]">
                            <span className="text-slate-400">
                              {language === 'or' ? 'ରାତ୍ରିମାନ:' : language === 'hi' ? 'रात्रिमान:' : 'Night Span:'}
                            </span>
                            <span className="font-mono text-cyan-300 font-bold">
                              {selectedDayInfo.ratrimana[language === 'or' ? 'strOr' : language === 'hi' ? 'strHi' : 'strEn']}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* ✨ SHUBHA BELA & AUSPICIOUS MUHURTAS (3D Emerald Card — Real Dynamic Classification) */}
                    <div className="p-3.5 rounded-2xl bg-gradient-to-br from-emerald-950/45 via-emerald-950/20 to-cosmic-950 border border-emerald-500/40 space-y-2 text-[11px] shadow-[0_10px_24px_rgba(16,185,129,0.12),inset_0_1px_0_rgba(167,243,208,0.12)]">
                      <div className="flex items-center justify-between gap-2 text-emerald-300 font-bold border-b border-emerald-500/25 pb-1.5 flex-wrap">
                        <span className="flex items-center gap-1.5 text-xs font-black">
                          <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                          <span>
                            {language === 'or'
                              ? 'ଶୁଭ ବେଳା ଓ ପବିତ୍ର ମୁହୂର୍ତ୍ତ'
                              : language === 'hi'
                              ? 'शुभ वेला एवं पवित्र मुहूर्त'
                              : 'Auspicious Belas & Muhurtas'}
                          </span>
                        </span>
                        <span className="flex items-center gap-1.5">
                          {isAbhijitActive && (
                            <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-emerald-500 text-slate-950 animate-pulse">
                              {language === 'or' ? '🔴 ଏବେ ଚାଲୁଅଛି' : language === 'hi' ? '🔴 अभी सक्रिय' : '🔴 Active Now'}
                            </span>
                          )}
                          {yogaMeta && (
                            <span className={`text-[9.5px] px-2 py-0.5 rounded-full border font-bold ${yogaBadgeClass}`}>
                              {yogaMeta[language]}
                            </span>
                          )}
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex justify-between items-center gap-2">
                          <span className="text-slate-300 flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                            <span>{language === 'or' ? 'ଅଭିଜିତ୍ ମୁହୂର୍ତ୍ତ:' : language === 'hi' ? 'अभिजित मुहूर्त:' : 'Abhijit Muhurta:'}</span>
                          </span>
                          <span className={`font-bold font-mono text-right ${isAbhijitActive ? 'text-emerald-200 font-black underline' : 'text-emerald-300'}`}>
                            {selectedDayInfo.advanceMuhurtas?.abhijit[language] ||
                              formatTimeRange(selectedDayInfo.panjika.muhurtas.abhijit.start, selectedDayInfo.panjika.muhurtas.abhijit.end)}
                          </span>
                        </div>

                        {isOdishaState && (
                          <>
                            <div className="flex justify-between items-center gap-2">
                              <span className="text-slate-300 flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                                <span>{language === 'or' ? 'ଅମୃତ ବେଳା:' : language === 'hi' ? 'अमृत वेला:' : 'Amrita Bela:'}</span>
                              </span>
                              <span className="font-bold text-emerald-300 font-mono text-right">{amritaStr}</span>
                            </div>

                            <div className="flex justify-between items-center gap-2">
                              <span className="text-slate-300 flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                                <span>{language === 'or' ? 'ମାହେନ୍ଦ୍ର ବେଳା:' : language === 'hi' ? 'माहेन्द्र वेला:' : 'Mahendra Bela:'}</span>
                              </span>
                              <span className="font-bold text-emerald-300 font-mono text-right">{mahendraStr}</span>
                            </div>
                          </>
                        )}

                        {selectedDayInfo.advanceMuhurtas?.brahmaMuhurta && (
                          <div className="flex justify-between items-center gap-2">
                            <span className="text-slate-300 flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                              <span>{language === 'or' ? 'ବ୍ରହ୍ମ ମୁହୂର୍ତ୍ତ:' : language === 'hi' ? 'ब्रह्म मुहूर्त:' : 'Brahma Muhurta:'}</span>
                            </span>
                            <span className="font-bold text-cyan-300 font-mono text-right">
                              {selectedDayInfo.advanceMuhurtas.brahmaMuhurta[language]}
                            </span>
                          </div>
                        )}

                        {selectedDayInfo.advanceMuhurtas?.vijaya && (
                          <div className="flex justify-between items-center gap-2">
                            <span className="text-slate-300 flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                              <span>{language === 'or' ? 'ବିଜୟ ମୁହୂର୍ତ୍ତ:' : language === 'hi' ? 'विजय मुहूर्त:' : 'Vijaya Muhurta:'}</span>
                            </span>
                            <span className="font-bold text-emerald-300 font-mono text-right">
                              {selectedDayInfo.advanceMuhurtas.vijaya[language]}
                            </span>
                          </div>
                        )}

                        {selectedDayInfo.advanceMuhurtas?.godhuli && (
                          <div className="flex justify-between items-center gap-2">
                            <span className="text-slate-300 flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                              <span>{language === 'or' ? 'ଗୋଧୂଳି ମୁହୂର୍ତ୍ତ:' : language === 'hi' ? 'गोधूलि मुहूर्त:' : 'Godhuli Muhurta:'}</span>
                            </span>
                            <span className="font-bold text-amber-300 font-mono text-right">
                              {selectedDayInfo.advanceMuhurtas.godhuli[language]}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* 🌞 TAMIL NALLA NERAM & GOWRI NALLA NERAM (Only for Tamil Thirukanitha / Tamil Nadu / Puducherry) */}
                    {selectedDayInfo.regionalCalendar?.tamilTimings && (
                      <div
                        data-testid="tamil-nalla-neram-card"
                        className="p-3.5 rounded-2xl bg-gradient-to-br from-amber-950/40 via-emerald-950/20 to-cosmic-950 border border-amber-400/45 space-y-2 text-[11px] shadow-[0_10px_24px_rgba(245,158,11,0.12),inset_0_1px_0_rgba(253,230,138,0.12)]"
                      >
                        <div className="flex items-center justify-between gap-2 text-amber-300 font-bold border-b border-amber-500/25 pb-1.5">
                          <span className="flex items-center gap-1.5 text-xs font-black">
                            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                            <span>
                              {language === 'or'
                                ? 'ତାମିଲ ନଲ୍ଲ ନେରମ୍ ଓ ଗୌରୀ ନଲ୍ଲ ନେରମ୍'
                                : language === 'hi'
                                ? 'तमिल नल्ल नेरम् एवं गौरी नल्ल नेरम्'
                                : 'Tamil Nalla Neram & Gowri Nalla Neram'}
                            </span>
                          </span>
                          <span className="text-[10px] text-emerald-300 font-bold">
                            {selectedDayInfo.regionalCalendar.secondaryEra?.[language]}
                          </span>
                        </div>
                        <div className="space-y-1.5">
                          <div className="flex justify-between items-center gap-2">
                            <span className="text-slate-300">
                              {language === 'or' ? 'ନଲ୍ଲ ନେରମ୍ (ପ୍ରାତଃ):' : language === 'hi' ? 'नल्ल नेरम् (प्रातः):' : 'Nalla Neram (Morning):'}
                            </span>
                            <span className="font-bold text-emerald-300 font-mono text-right">
                              {selectedDayInfo.regionalCalendar.tamilTimings.nallaNeramMorning[language]}
                            </span>
                          </div>
                          <div className="flex justify-between items-center gap-2">
                            <span className="text-slate-300">
                              {language === 'or' ? 'ନଲ୍ଲ ନେରମ୍ (ସନ୍ଧ୍ୟା):' : language === 'hi' ? 'नल्ल नेरम् (सायं):' : 'Nalla Neram (Evening):'}
                            </span>
                            <span className="font-bold text-emerald-300 font-mono text-right">
                              {selectedDayInfo.regionalCalendar.tamilTimings.nallaNeramEvening[language]}
                            </span>
                          </div>
                          <div className="flex justify-between items-center gap-2">
                            <span className="text-slate-300">
                              {language === 'or' ? 'ଗୌରୀ ନଲ୍ଲ ନେରମ୍ (ଦିବା):' : language === 'hi' ? 'गौरी नल्ल नेरम् (दिवा):' : 'Gowri Nalla Neram (Morning):'}
                            </span>
                            <span className="font-bold text-amber-300 font-mono text-right">
                              {selectedDayInfo.regionalCalendar.tamilTimings.gowriMorning[language]}
                            </span>
                          </div>
                          <div className="flex justify-between items-center gap-2">
                            <span className="text-slate-300">
                              {language === 'or' ? 'ଗୌରୀ ନଲ୍ଲ ନେରମ୍ (ସନ୍ଧ୍ୟା):' : language === 'hi' ? 'गौरी नल्ल नेरम् (रात्रि):' : 'Gowri Nalla Neram (Evening):'}
                            </span>
                            <span className="font-bold text-amber-300 font-mono text-right">
                              {selectedDayInfo.regionalCalendar.tamilTimings.gowriEvening[language]}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* 🕒 BARJITA SAMAYA & ASHUBHA KAALA (3D Ruby Card) */}
                    <div className="p-3.5 rounded-2xl bg-gradient-to-br from-rose-950/45 via-rose-950/20 to-cosmic-950 border border-rose-500/40 space-y-2 text-[11px] shadow-[0_10px_24px_rgba(244,63,94,0.12),inset_0_1px_0_rgba(253,164,175,0.12)]">
                      <div className="flex items-center justify-between gap-2 text-rose-300 font-bold border-b border-rose-500/25 pb-1.5 flex-wrap">
                        <span className="flex items-center gap-1.5 text-xs font-black">
                          <Clock className="w-3.5 h-3.5 text-rose-400" />
                          <span>
                            {language === 'or'
                              ? 'ବର୍ଜିତ ସମୟ ଓ ଅଶୁଭ କାଳ'
                              : language === 'hi'
                              ? 'वर्जित समय एवं अशुभ काल'
                              : 'Inauspicious Timings'}
                          </span>
                        </span>
                        <span className="flex items-center gap-1.5">
                          {isRahuActive && (
                            <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-rose-500 text-white animate-pulse">
                              {language === 'or' ? '⚠️ ରାହୁ କାଳ ଚାଲୁଅଛି' : language === 'hi' ? '⚠️ राहु काल सक्रिय' : '⚠️ Rahu Kaal Active'}
                            </span>
                          )}
                          <span className="text-[10px] text-rose-400 font-bold">
                            {language === 'or' ? 'ଯାତ୍ରା-କର୍ମ ବର୍ଜନୀୟ' : language === 'hi' ? 'नए कार्य वर्जित' : 'Avoid New Starts'}
                          </span>
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex justify-between items-center gap-2">
                          <span className="text-slate-300 flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                            <span>{language === 'or' ? 'ରାହୁ କାଳ:' : language === 'hi' ? 'राहु काल:' : 'Rahu Kaal:'}</span>
                          </span>
                          <span className={`font-bold font-mono text-right ${isRahuActive ? 'text-rose-200 font-black underline' : 'text-rose-300'}`}>
                            {selectedDayInfo.advanceMuhurtas?.rahuKaal[language] ||
                              formatTimeRange(selectedDayInfo.panjika.muhurtas.rahuKaal.start, selectedDayInfo.panjika.muhurtas.rahuKaal.end)}
                          </span>
                        </div>

                        <div className="flex justify-between items-center gap-2">
                          <span className="text-slate-300 flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                            <span>{language === 'or' ? 'ଯମଗଣ୍ଡ:' : language === 'hi' ? 'यमगण्ड:' : 'Yamaganda:'}</span>
                          </span>
                          <span className="font-bold text-rose-300 font-mono text-right">
                            {selectedDayInfo.advanceMuhurtas?.yamaganda[language] ||
                              formatTimeRange(selectedDayInfo.panjika.muhurtas.yamaganda.start, selectedDayInfo.panjika.muhurtas.yamaganda.end)}
                          </span>
                        </div>

                        {isOdishaState && (
                          <>
                            <div className="flex justify-between items-center gap-2">
                              <span className="text-slate-300 flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                                <span>{language === 'or' ? 'କାଳ ବେଳା:' : language === 'hi' ? 'काल वेला:' : 'Kala Bela:'}</span>
                              </span>
                              <span className="font-bold text-rose-300 font-mono text-right">{kalaStr}</span>
                            </div>

                            <div className="flex justify-between items-center gap-2">
                              <span className="text-slate-300 flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                                <span>{language === 'or' ? 'ବାର ବେଳା:' : language === 'hi' ? 'वार वेला:' : 'Vara Bela:'}</span>
                              </span>
                              <span className="font-bold text-rose-300 font-mono text-right">{varaStr}</span>
                            </div>
                          </>
                        )}

                        {selectedDayInfo.advanceMuhurtas?.gulikaKaal && (
                          <div className="flex justify-between items-center gap-2">
                            <span className="text-slate-300 flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                              <span>{language === 'or' ? 'ଗୁଳିକ କାଳ:' : language === 'hi' ? 'गुलिक काल:' : 'Gulika Kaal:'}</span>
                            </span>
                            <span className="font-bold text-amber-300 font-mono text-right">
                              {selectedDayInfo.advanceMuhurtas.gulikaKaal[language]}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* TAB 2: ASTROLOGY, SPUTA & SHASTRA (3D Trilingual Cards) */}
              {inspectorTab === 'astrology' && (() => {
                const tcI18n = getTarabalaChandrabalaI18n(selectedDayInfo);
                const foodI18n = getTithiFoodRestrictionI18n(selectedDayInfo.tithiNumber);
                return (
                  <div className="space-y-2.5 text-xs text-slate-300 animate-in fade-in duration-200">
                    {/* Surya & Chandra Rashi */}
                    <div className="p-3 rounded-2xl bg-gradient-to-br from-cosmic-950/90 to-[#0e1729] border border-slate-700/80 space-y-2 text-[11px] shadow-[0_8px_20px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.06)]">
                      <div className="flex justify-between items-center border-b border-slate-800 pb-1.5">
                        <span className="text-slate-300 flex items-center gap-1.5 font-semibold">
                          <span>☀️</span>
                          <span>{language === 'or' ? 'ରବି ରାଶି ସ୍ଫୁଟ' : language === 'hi' ? 'सूर्य राशि स्फुट' : 'Solar Sidereal Rashi'}</span>
                        </span>
                        <span className="font-bold text-amber-300">
                          {selectedDayInfo.suryaRashiInfo?.[language === 'or' ? 'rashiOr' : language === 'hi' ? 'rashiHi' : 'rashiEn']} (
                          {language === 'or'
                            ? selectedDayInfo.suryaRashiInfo?.degreesStrOr
                            : formatNumber(selectedDayInfo.suryaRashiInfo?.degreesStrEn || '')}
                          )
                        </span>
                      </div>
                      <div className="flex justify-between items-center border-b border-slate-800 pb-1.5">
                        <span className="text-slate-300 flex items-center gap-1.5 font-semibold">
                          <span>🌙</span>
                          <span>{language === 'or' ? 'ଚନ୍ଦ୍ର ରାଶି ସ୍ଫୁଟ' : language === 'hi' ? 'चंद्र राशि स्फुट' : 'Lunar Sidereal Rashi'}</span>
                        </span>
                        <span className="font-bold text-cyan-300">
                          {selectedDayInfo.chandraRashiInfo?.[language === 'or' ? 'rashiOr' : language === 'hi' ? 'rashiHi' : 'rashiEn']} (
                          {language === 'or'
                            ? selectedDayInfo.chandraRashiInfo?.degreesStrOr
                            : formatNumber(selectedDayInfo.chandraRashiInfo?.degreesStrEn || '')}
                          )
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-[10px] text-slate-400 pt-0.5">
                        <span>
                          {language === 'or' ? 'ନିରାୟଣ ଲାହିଡ଼ୀ ଅୟନାଂଶ:' : language === 'hi' ? 'निरयण लाहिड़ी अयनांश:' : 'Lahiri Nirayana Ayanamsa:'}
                        </span>
                        <span className="font-mono text-slate-200">{formatNumber(selectedDayInfo.panjika.ayanamsa.toFixed(2))}°</span>
                      </div>
                    </div>

                    {/* Dinamana & Ratrimana Traditional Card */}
                    {selectedDayInfo.dinamana && (
                      <div className="p-3 rounded-2xl bg-gradient-to-br from-amber-950/35 to-cosmic-950 border border-amber-500/35 text-[11px] shadow-[0_8px_18px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.06)] space-y-1.5">
                        <div className="text-amber-300 font-bold flex items-center gap-1.5">
                          <Sun className="w-3.5 h-3.5 text-amber-400" />
                          <span>
                            {language === 'or'
                              ? 'ଦିନମାନ ଓ ରାତ୍ରିମାନ ବିଚାର'
                              : language === 'hi'
                              ? 'दिनमान एवं रात्रिमान विचार'
                              : 'Daylight & Nighttime Span'}
                          </span>
                        </div>
                        <div className="flex justify-between text-slate-200 text-[10.5px]">
                          <span className="text-slate-400">
                            {language === 'or' ? 'ଦିନମାନ:' : language === 'hi' ? 'दिनमान:' : 'Daytime Duration:'}
                          </span>
                          <span className="font-bold font-mono text-amber-300">
                            {selectedDayInfo.dinamana[language === 'or' ? 'strOr' : language === 'hi' ? 'strHi' : 'strEn']}
                          </span>
                        </div>
                        {selectedDayInfo.ratrimana && (
                          <div className="flex justify-between text-slate-200 text-[10.5px] border-t border-amber-500/20 pt-1">
                            <span className="text-slate-400">
                              {language === 'or' ? 'ରାତ୍ରିମାନ:' : language === 'hi' ? 'रात्रिमान:' : 'Nighttime Duration:'}
                            </span>
                            <span className="font-bold font-mono text-cyan-300">
                              {selectedDayInfo.ratrimana[language === 'or' ? 'strOr' : language === 'hi' ? 'strHi' : 'strEn']}
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Tarabala & Chandrabala (Jyotisha-corrected + Trilingual) */}
                    <div className="p-3 rounded-2xl bg-indigo-950/35 border border-indigo-500/35 space-y-1.5 text-[11px] shadow-xs">
                      <div className="text-indigo-300 font-bold flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                        <span>
                          {language === 'or'
                            ? 'ତାରାବଳ ଓ ଚନ୍ଦ୍ରବଳ ବିଚାର'
                            : language === 'hi'
                            ? 'ताराबल एवं चंद्रबल विचार'
                            : 'Tarabala & Chandrabala Alignment'}
                        </span>
                      </div>
                      <div className="text-[10.5px] text-slate-200 leading-relaxed">
                        <span className="text-amber-400 font-bold">
                          {language === 'or' ? 'ତାରାବଳ: ' : language === 'hi' ? 'ताराबल: ' : 'Tarabala: '}
                        </span>
                        <span>{tcI18n.tarabala[language]}</span>
                      </div>
                      <div className="text-[10.5px] text-slate-200 leading-relaxed">
                        <span className="text-cyan-400 font-bold">
                          {language === 'or' ? 'ଚନ୍ଦ୍ରବଳ: ' : language === 'hi' ? 'चंद्रबल: ' : 'Chandrabala: '}
                        </span>
                        <span>{tcI18n.chandrabala[language]}</span>
                      </div>
                    </div>

                    {/* Food Injunction (Trilingual) */}
                    <div className="p-3 rounded-2xl bg-rose-950/35 border border-rose-500/35 text-rose-200 text-[11px] shadow-xs">
                      <div className="flex items-center gap-1.5 text-[10px] font-bold text-rose-400 uppercase tracking-wider">
                        <AlertCircle className="w-3.5 h-3.5" />
                        <span>{t('food_restriction_label')}</span>
                      </div>
                      <div className="text-xs mt-1 font-medium text-slate-100 leading-relaxed">
                        {foodI18n[language]}
                      </div>
                    </div>

                    {/* Panjika Comparative Notes */}
                    {selectedDayInfo.panjikaNotes && (
                      <div className="p-3 rounded-2xl bg-amber-950/35 border border-amber-500/35 text-[11px] shadow-xs">
                        <span className="font-bold text-amber-300 block mb-0.5">
                          📜 {selectedPanjika[language === 'or' ? 'nameOr' : language === 'hi' ? 'nameHi' : 'nameEn']}{' '}
                          {language === 'or' ? 'ବିଶେଷତା:' : language === 'hi' ? 'विशेषता:' : 'Notes:'}
                        </span>
                        <p className="text-slate-300 text-[10.5px] leading-relaxed">
                          {selectedDayInfo.panjikaNotes[language]}
                        </p>
                      </div>
                    )}

                    {/* Open Full Daily Sheet Button */}
                    <button
                      type="button"
                      onClick={() => setViewMode('daily')}
                      className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-500/25 via-cosmic-gold/20 to-amber-500/25 hover:bg-cosmic-gold/35 border border-cosmic-gold/50 text-amber-200 font-bold text-xs transition-all hover:-translate-y-0.5 flex items-center justify-center gap-1.5 cursor-pointer shadow-[0_8px_18px_rgba(245,158,11,0.16)]"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>
                        {language === 'or'
                          ? 'ସମ୍ପୂର୍ଣ୍ଣ ଦୈନିକ ପାଞ୍ଜି ପତ୍ରିକା ଖୋଲନ୍ତୁ'
                          : language === 'hi'
                          ? 'संपूर्ण दैनिक पंचांग पत्रिका खोलें'
                          : 'Open Complete Daily Panjika Sheet'}
                      </span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })()}

              {/* TAB 3: NAVAGRAHA REAL ASTRONOMICAL SPUTA + 3D MANDALA */}
              {inspectorTab === 'navagraha' && liveNavagrahaSputa && (
                <div className="space-y-3 text-xs text-slate-300 animate-in fade-in duration-200">
                  {/* Interactive 3D Planetary Zodiac Mandala */}
                  <NavagrahaMandala3D
                    sputa={liveNavagrahaSputa}
                    isToday={isSelectedToday}
                    language={language}
                    formatNumber={formatNumber}
                  />

                  {/* Ayanamsa Banner */}
                  <div className="p-2.5 rounded-xl bg-cosmic-950/85 border border-slate-800 flex items-center justify-between text-[11px] shadow-xs">
                    <span className="text-slate-400 flex items-center gap-1.5 font-medium">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      <span>
                        {language === 'or'
                          ? 'ନିରାୟଣ ଲାହିଡ଼ୀ ଅୟନାଂଶ:'
                          : language === 'hi'
                          ? 'निरयण लाहिड़ी अयनांश:'
                          : 'Lahiri Nirayana Ayanamsa:'}
                      </span>
                    </span>
                    <span className="font-bold font-mono text-amber-300">
                      {language === 'or'
                        ? liveNavagrahaSputa.ayanamsaStrOr
                        : language === 'hi'
                        ? (liveNavagrahaSputa.ayanamsaStrHi || formatNumber(liveNavagrahaSputa.ayanamsaStrEn.replace(/\(Lahiri\)/i, '(लाहिड़ी)')))
                        : liveNavagrahaSputa.ayanamsaStrEn}
                    </span>
                  </div>

                  {/* 9 Planets Sputa 3D Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {liveNavagrahaSputa.grahas.map((graha) => (
                      <div
                        key={graha.id}
                        className="p-2.5 rounded-xl bg-gradient-to-br from-cosmic-900/75 to-cosmic-950/90 border border-slate-800/90 hover:border-amber-500/45 hover:-translate-y-0.5 transition-all flex flex-col justify-between shadow-[0_6px_14px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.06)]"
                      >
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <span className="font-bold text-white flex items-center gap-1.5 text-xs">
                            <span>{graha.icon}</span>
                            <span>{graha[language === 'or' ? 'nameOr' : language === 'hi' ? 'nameHi' : 'nameEn']}</span>
                          </span>
                          <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold border ${
                            graha.isRetrograde
                              ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                              : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                          }`}>
                            {graha[language === 'or' ? 'retrogradeLabelOr' : language === 'hi' ? 'retrogradeLabelHi' : 'retrogradeLabelEn']}
                          </span>
                        </div>

                        <div className="space-y-0.5 text-[11px]">
                          <div className="flex justify-between gap-1">
                            <span className="text-slate-400">
                              {language === 'or' ? 'ରାଶି:' : language === 'hi' ? 'राशि:' : 'Sign:'}
                            </span>
                            <span className="font-bold text-amber-300 text-right">
                              {graha[language === 'or' ? 'rashiOr' : language === 'hi' ? 'rashiHi' : 'rashiEn']} (
                              {language === 'or' ? graha.degMinSecOr : formatNumber(graha.degMinSecEn)})
                            </span>
                          </div>
                          <div className="flex justify-between gap-1 text-[10px]">
                            <span className="text-slate-400">
                              {language === 'or' ? 'ନକ୍ଷତ୍ର:' : language === 'hi' ? 'नक्षत्र:' : 'Nakshatra:'}
                            </span>
                            <span className="text-cyan-300 font-medium text-right">
                              {graha[language === 'or' ? 'nakshatraOr' : language === 'hi' ? 'nakshatraHi' : 'nakshatraEn']} (
                              {language === 'or' ? 'ପାଦ' : language === 'hi' ? 'पाद' : 'Pada'} {formatNumber(graha.pada)})
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Panjika Comparison Quick Trigger */}
                  <button
                    type="button"
                    onClick={() => setIsPanjikaCompareOpen(true)}
                    className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-500/20 via-cosmic-gold/20 to-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 font-bold text-xs transition-all hover:-translate-y-0.5 flex items-center justify-center gap-1.5 cursor-pointer shadow-md mt-1"
                  >
                    <Scale className="w-3.5 h-3.5 text-amber-400" />
                    <span>
                      {isOdishaState
                        ? language === 'or'
                          ? '୬ଟି ମୁଖ୍ୟ ପାଞ୍ଜିକା ତୁଳନା ସାରଣୀ ଖୋଲନ୍ତୁ'
                          : language === 'hi'
                          ? '६ प्रमुख पंचांग तुलना तालिका खोलें'
                          : 'Compare 6 Canonical Panjikas'
                        : language === 'or'
                        ? 'ପ୍ରମୁଖ ଭାରତୀୟ ପଞ୍ଚାଙ୍ଗ ତୁଳନା ସାରଣୀ ଖୋଲନ୍ତୁ'
                        : language === 'hi'
                        ? 'प्रमुख भारतीय पंचांग तुलना तालिका खोलें'
                        : 'Compare Classical Indian Panchangs'}
                    </span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* TAB 4: CHOGHADIYA & PLANETARY HORAS + 3D DIAL */}
              {inspectorTab === 'choghadiya' && (() => {
                const activeSlots =
                  choghadiyaViewPeriod === 'night'
                    ? liveChoghadiya.nightChoghadiya
                    : liveChoghadiya.dayChoghadiya;
                const rulerHiMap: Record<string, string> = {
                  Sun: 'सूर्य',
                  Moon: 'चंद्र',
                  Mars: 'मंगल',
                  Mercury: 'बुध',
                  Jupiter: 'गुरु',
                  Venus: 'शुक्र',
                  Saturn: 'शनि'
                };
                const formatMinsLocalized = (totalMin: number) => {
                  const mm = ((totalMin % 1440) + 1440) % 1440;
                  const h24 = Math.floor(mm / 60);
                  const min = mm % 60;
                  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
                  const suffix = language === 'hi' ? (h24 < 12 ? 'सुबह' : 'शाम') : h24 < 12 ? 'AM' : 'PM';
                  return `${formatNumber(String(h12).padStart(2, '0'))}:${formatNumber(String(min).padStart(2, '0'))} ${suffix}`;
                };

                return (
                  <div className="space-y-3 text-xs text-slate-300 animate-in fade-in duration-200">
                    {/* Sub-period 3D Toggle: Day / Night / Hora */}
                    <div className="grid grid-cols-3 gap-1.5 p-1.5 bg-cosmic-950/95 border border-slate-800 rounded-xl shadow-[inset_0_2px_6px_rgba(0,0,0,0.75)] text-[11px]">
                      <button
                        type="button"
                        onClick={() => {
                          choghadiyaUserPickedRef.current = true;
                          setChoghadiyaViewPeriod('day');
                        }}
                        className={`py-1.5 px-2 rounded-lg font-bold transition-all text-center flex items-center justify-center gap-1 cursor-pointer active:scale-95 ${
                          choghadiyaViewPeriod === 'day'
                            ? 'bg-gradient-to-b from-amber-500/30 to-amber-600/20 text-amber-200 border border-amber-400/55 shadow-sm font-black'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <span>☀️</span>
                        <span>{language === 'or' ? 'ଦିବା ଚୌଘଡ଼ିଆ' : language === 'hi' ? 'दिवा चौघड़िया' : 'Day'}</span>
                        {isDayChoghadiyaLiveNow && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          choghadiyaUserPickedRef.current = true;
                          setChoghadiyaViewPeriod('night');
                        }}
                        className={`py-1.5 px-2 rounded-lg font-bold transition-all text-center flex items-center justify-center gap-1 cursor-pointer active:scale-95 ${
                          choghadiyaViewPeriod === 'night'
                            ? 'bg-gradient-to-b from-purple-500/30 to-indigo-600/20 text-purple-200 border border-purple-400/55 shadow-sm font-black'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <span>🌙</span>
                        <span>{language === 'or' ? 'ରାତ୍ରି ଚୌଘଡ଼ିଆ' : language === 'hi' ? 'रात्रि चौघड़िया' : 'Night'}</span>
                        {isNightChoghadiyaLiveNow && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          choghadiyaUserPickedRef.current = true;
                          setChoghadiyaViewPeriod('hora');
                        }}
                        className={`py-1.5 px-2 rounded-lg font-bold transition-all text-center flex items-center justify-center gap-1 cursor-pointer active:scale-95 ${
                          choghadiyaViewPeriod === 'hora'
                            ? 'bg-gradient-to-b from-sky-500/30 to-cyan-600/20 text-sky-200 border border-sky-400/55 shadow-sm font-black'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <span>🪐</span>
                        <span>{language === 'or' ? 'ଗ୍ରହ ହୋରା' : language === 'hi' ? 'ग्रह होरा' : 'Hora'}</span>
                      </button>
                    </div>

                    {/* Interactive 3D Choghadiya Dial & Cards */}
                    {(choghadiyaViewPeriod === 'day' || choghadiyaViewPeriod === 'night') && (
                      <div className="space-y-2.5">
                        <ChoghadiyaDial3D
                          slots={activeSlots}
                          period={choghadiyaViewPeriod}
                          isToday={isSelectedToday}
                          language={language}
                          formatNumber={formatNumber}
                          selectedSlotIdx={selectedChoghadiyaSlotIdx}
                          onSelectSlot={setSelectedChoghadiyaSlotIdx}
                          hasLiveInOtherPeriod={
                            choghadiyaViewPeriod === 'day' ? isNightChoghadiyaLiveNow : isDayChoghadiyaLiveNow
                          }
                          onSwitchToLivePeriod={() => {
                            choghadiyaUserPickedRef.current = true;
                            setChoghadiyaViewPeriod(choghadiyaViewPeriod === 'day' ? 'night' : 'day');
                          }}
                        />

                        <div className="text-[11px] text-slate-400 flex items-center justify-between px-1">
                          <span>
                            {choghadiyaViewPeriod === 'day'
                              ? (language === 'or'
                                  ? '☀️ ସୂର୍ଯ୍ୟୋଦୟରୁ ସୂର୍ଯ୍ୟାସ୍ତ ମଧ୍ୟରେ ୮ଟି ମୁହୂର୍ତ୍ତ:'
                                  : language === 'hi'
                                  ? '☀️ सूर्योदय से सूर्यास्त तक ८ प्रहर:'
                                  : '☀️ 8 Day Choghadiya Periods (Sunrise–Sunset):')
                              : (language === 'or'
                                  ? '🌙 ସୂର୍ଯ୍ୟାସ୍ତରୁ ପରଦିନ ସୂର୍ଯ୍ୟୋଦୟ ମଧ୍ୟରେ ୮ଟି ମୁହୂର୍ତ୍ତ:'
                                  : language === 'hi'
                                  ? '🌙 सूर्यास्त से सूर्योदय तक ८ रात्रि प्रहर:'
                                  : '🌙 8 Night Choghadiya Periods (Sunset–Sunrise):')}
                          </span>
                          <span className="text-amber-400/90 font-medium shrink-0">
                            {language === 'or' ? '୮ ଘଟୀ ବିଭାଜନ' : language === 'hi' ? '८ विभाग' : '8 Slots'}
                          </span>
                        </div>

                        {activeSlots.map((slot) => {
                          const isAuspicious = slot.nature === 'shubh';
                          const isNeutral = slot.nature === 'char';
                          const isLiveSlot = Boolean(slot.isCurrent && isSelectedToday);
                          const isFocusedSlot = selectedChoghadiyaSlotIdx === slot.index;
                          const rulerLocalized =
                            language === 'or'
                              ? slot.rulerOr
                              : language === 'hi'
                              ? rulerHiMap[slot.rulerEn] || slot.rulerEn
                              : slot.rulerEn;
                          const natureLabel =
                            language === 'or'
                              ? slot.natureOr
                              : isAuspicious
                              ? (language === 'hi' ? 'शुभ / उत्तम' : 'Auspicious')
                              : isNeutral
                              ? (language === 'hi' ? 'चर / मध्यम' : 'Neutral')
                              : (language === 'hi' ? 'अशुभ (वर्ज्य)' : 'Avoid');

                          return (
                            <div
                              key={`${slot.period}-${slot.index}`}
                              role="button"
                              tabIndex={0}
                              onClick={() => setSelectedChoghadiyaSlotIdx(slot.index)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  setSelectedChoghadiyaSlotIdx(slot.index);
                                }
                              }}
                              className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                                isLiveSlot || isFocusedSlot
                                  ? 'bg-amber-500/15 border-amber-400 shadow-[0_8px_18px_rgba(245,158,11,0.2)] ring-1 ring-amber-400/50 -translate-y-0.5'
                                  : isAuspicious
                                  ? 'bg-emerald-950/20 border-emerald-500/35 hover:border-emerald-400/60'
                                  : isNeutral
                                  ? 'bg-sky-950/20 border-sky-500/35 hover:border-sky-400/60'
                                  : 'bg-rose-950/20 border-rose-500/35 hover:border-rose-400/60'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 mb-1">
                                <div className="flex items-center gap-2 min-w-0 flex-wrap">
                                  <span className="font-bold text-sm text-white">
                                    {slot[language === 'or' ? 'nameOr' : language === 'hi' ? 'nameHi' : 'nameEn']}
                                  </span>
                                  <span className="text-[10px] text-slate-400">({rulerLocalized})</span>
                                  {isLiveSlot && (
                                    <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-cosmic-950 font-black text-[9px] tracking-wider animate-pulse">
                                      {language === 'or' ? '🔴 ଏବେ ଚାଲୁଅଛି' : language === 'hi' ? '🔴 अभी सक्रिय' : '🔴 Live Now'}
                                    </span>
                                  )}
                                </div>
                                <span
                                  className={`text-[10px] px-2 py-0.5 rounded-full font-bold border flex-shrink-0 whitespace-nowrap ${
                                    isAuspicious
                                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                      : isNeutral
                                      ? 'bg-sky-500/20 text-sky-300 border-sky-500/40'
                                      : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                                  }`}
                                >
                                  {natureLabel}
                                </span>
                              </div>
                              <div className="flex items-center justify-between text-[11px] text-slate-300">
                                <span className="font-mono text-amber-200/90 font-medium">
                                  ⏰ {language === 'or'
                                    ? slot.timeRangeOr
                                    : language === 'hi'
                                    ? formatOdiaTimeWindow(slot.startMinutes, slot.endMinutes).hi
                                    : slot.timeRangeEn}
                                </span>
                              </div>
                              <p className="text-[10px] text-slate-400 mt-1 leading-relaxed">
                                {localizeChoghadiyaSlot(slot, language).significance}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* 24-Hour Planetary Horas */}
                    {choghadiyaViewPeriod === 'hora' && (
                      <div className="space-y-2">
                        <div className="p-2.5 rounded-xl bg-sky-950/35 border border-sky-500/35 text-[11px] text-sky-200 leading-relaxed">
                          {language === 'or' ? (
                            <>
                              🪐 ସୂର୍ଯ୍ୟୋଦୟରୁ ଆରମ୍ଭ କରି ପ୍ରତ୍ୟେକ ଘଣ୍ଟା ଗୋଟିଏ ଗ୍ରହଙ୍କ ହୋରା ଅଧୀନରେ ଥାଏ। {isSelectedToday ? 'ଆଜି' : 'ଏହି ଦିନର'} ପ୍ରଥମ ହୋରା:{' '}
                              <strong className="text-amber-300">{liveHoras[0]?.planetNameOr}</strong>।
                            </>
                          ) : language === 'hi' ? (
                            <>
                              🪐 सूर्योदय से प्रत्येक वैदिक घण्टा एक ग्रह होरा के अधीन होता है। {isSelectedToday ? 'आज की' : 'इस दिन की'} प्रथम होरा:{' '}
                              <strong className="text-amber-300">{liveHoras[0]?.planetNameHi}</strong>।
                            </>
                          ) : (
                            <>
                              🪐 Starting from sunrise, each planetary hour is ruled by one Graha. {isSelectedToday ? 'First Hora Lord today:' : 'First Hora Lord on this date:'}{' '}
                              <strong className="text-amber-300">{liveHoras[0]?.planetNameEn}</strong>.
                            </>
                          )}
                        </div>

                        <div className="space-y-1.5 max-h-96 overflow-y-auto pr-1 cosmic-scrollbar">
                          {liveHoras.map((hora) => {
                            const isLiveHora = Boolean(hora.isCurrent && isSelectedToday);
                            return (
                              <div
                                key={hora.index}
                                className={`p-2.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-[11px] transition-all ${
                                  isLiveHora
                                    ? 'bg-amber-500/20 border-amber-400 shadow-md ring-1 ring-amber-400/40'
                                    : 'bg-cosmic-950/75 border-slate-800/80 hover:border-slate-700'
                                }`}
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="font-mono text-[10px] text-slate-400 w-6">
                                    #{formatNumber(hora.hourOfSunrise)}
                                  </span>
                                  <span className="font-bold text-white text-xs">
                                    {hora[language === 'or' ? 'planetNameOr' : language === 'hi' ? 'planetNameHi' : 'planetNameEn']}{' '}
                                    {language === 'or' ? 'ହୋରା' : language === 'hi' ? 'होरा' : 'Hora'}
                                  </span>
                                  {isLiveHora && (
                                    <span className="text-[9px] px-1.5 py-0.5 bg-amber-500 text-cosmic-950 font-black rounded-full animate-pulse">
                                      {language === 'or' ? 'ସକ୍ରିୟ' : language === 'hi' ? 'सक्रिय' : 'Live'}
                                    </span>
                                  )}
                                </div>
                                <div className="sm:text-right min-w-0">
                                  <div className="font-mono text-amber-300 text-[10px]">
                                    {language === 'or'
                                      ? hora.timeRangeOr
                                      : `${formatMinsLocalized(hora.startMinutes)} – ${formatMinsLocalized(hora.endMinutes)}`}
                                  </div>
                                  <div className="text-[9.5px] text-slate-400 leading-snug">
                                    {language === 'or'
                                      ? hora.recommendationOr
                                      : hora.nature === 'shubh'
                                      ? (language === 'hi' ? 'शुभ कार्य एवं मंत्र सिद्धि हेतु श्रेष्ठ' : 'Auspicious for new ventures & rituals')
                                      : hora.nature === 'sam'
                                      ? (language === 'hi' ? 'व्यापार, यात्रा एवं संवाद हेतु अनुकूल' : 'Favorable for communication & trade')
                                      : (language === 'hi' ? 'सामान्य कर्म — बड़े अनुबंध टालें' : 'Moderate — avoid major ventures')}
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* TAB: DAILY 12 LAGNAS (ASCENDANTS) + 3D BHACHAKRA DIAL */}
              {inspectorTab === 'lagna' && (() => {
                const elemHiMap: Record<string, string> = {
                  'ଅଗ୍ନି': 'अग्नि',
                  'ପୃଥିବୀ': 'पृथ्वी',
                  'ବାୟୁ': 'वायु',
                  'ଜଳ': 'जल'
                };
                const elemEnMap: Record<string, string> = {
                  'ଅଗ୍ନି': 'Fire',
                  'ପୃଥିବୀ': 'Earth',
                  'ବାୟୁ': 'Air',
                  'ଜଳ': 'Water'
                };
                const getNatureText = (nat: DailyLagnaInfo['nature']) =>
                  nat === 'sthira'
                    ? (language === 'or' ? 'ସ୍ଥିର' : language === 'hi' ? 'स्थिर' : 'Fixed')
                    : nat === 'chara'
                    ? (language === 'or' ? 'ଚର' : language === 'hi' ? 'चर' : 'Movable')
                    : (language === 'or' ? 'ଦ୍ୱିସ୍ୱଭାବ' : language === 'hi' ? 'द्विस्वभाव' : 'Dual');
                const getElementText = (elOr: string) =>
                  language === 'or' ? elOr : language === 'hi' ? elemHiMap[elOr] || elOr : elemEnMap[elOr] || elOr;

                return (
                  <div className="space-y-3 text-xs text-slate-300 animate-in fade-in duration-200">
                    {/* Interactive 3D Bhachakra Lagna Wheel */}
                    <BhachakraLagnaRing3D
                      lagnas={liveLagnas}
                      isToday={isSelectedToday}
                      language={language}
                      formatNumber={formatNumber}
                    />

                    {/* Active Lagna Hero Banner (Strictly Only When Inspecting Today) */}
                    {isSelectedToday && liveCurrentLagna ? (
                      <div className="p-3 rounded-2xl bg-gradient-to-br from-amber-500/20 via-amber-950/30 to-cosmic-950 border border-amber-400/60 shadow-lg space-y-1.5">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="flex items-center gap-1.5 text-xs font-black text-amber-300">
                            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping" />
                            <span>
                              {language === 'or'
                                ? '🔴 ବର୍ତ୍ତମାନ ଉଦିତ ଲଗ୍ନ:'
                                : language === 'hi'
                                ? '🔴 वर्तमान उदित लग्न:'
                                : '🔴 Active Ascendant:'}
                            </span>
                            <span className="text-white text-sm underline decoration-amber-400 font-bold">
                              {liveCurrentLagna[language === 'or' ? 'rashiNameOr' : language === 'hi' ? 'rashiNameHi' : 'rashiNameEn']}{' '}
                              {language === 'or' ? 'ଲଗ୍ନ' : language === 'hi' ? 'लग्न' : 'Lagna'}
                            </span>
                          </span>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                            liveCurrentLagna.nature === 'sthira'
                              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                              : liveCurrentLagna.nature === 'chara'
                              ? 'bg-sky-500/20 text-sky-300 border-sky-500/40'
                              : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                          }`}>
                            {getNatureText(liveCurrentLagna.nature)} • {getElementText(liveCurrentLagna.elementOr)}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-slate-300 pt-0.5">
                          <span>
                            {language === 'or' ? 'ଲଗ୍ନାଧିପତି:' : language === 'hi' ? 'लग्नाधिपति:' : 'Lagna Lord:'}{' '}
                            <strong className="text-amber-200">
                              {liveCurrentLagna[language === 'or' ? 'lordOr' : language === 'hi' ? 'lordHi' : 'lordEn']}
                            </strong>
                          </span>
                          <span className="font-mono text-amber-300 font-bold">
                            ⏰ {language === 'or'
                              ? liveCurrentLagna.timeRangeOr
                              : language === 'hi'
                              ? formatOdiaTimeWindow(liveCurrentLagna.startMinutes, liveCurrentLagna.endMinutes).hi
                              : liveCurrentLagna.timeRangeEn}
                          </span>
                        </div>

                        <p className="text-[10px] text-amber-100/90 leading-relaxed bg-black/30 p-2 rounded-xl border border-amber-500/20">
                          ✨ {localizeLagnaDetails(liveCurrentLagna, language).suitability}
                        </p>
                      </div>
                    ) : (
                      <div className="p-2.5 rounded-xl bg-cosmic-950/75 border border-slate-800 text-slate-400 text-center text-[11px]">
                        {language === 'or'
                          ? 'ପ୍ରତ୍ୟେକ ଦିନ ସୂର୍ଯ୍ୟୋଦୟରୁ ୨୪ ଘଣ୍ଟା ମଧ୍ୟରେ ୧୨ଟି ଲଗ୍ନ ଉଦିତ ହୁଅନ୍ତି।'
                          : language === 'hi'
                          ? 'प्रत्येक दिन सूर्योदय से २४ घण्टे के भीतर १२ लग्न क्रमशः उदित होते हैं।'
                          : 'All 12 Ascendants (Lagnas) rise sequentially across 24 hours from sunrise.'}
                      </div>
                    )}

                    {/* 12 Lagnas Chronological Matrix */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] text-slate-400 px-1 font-medium">
                        <span>
                          {language === 'or'
                            ? '🌅 ଦୈନିକ ୧୨ ଲଗ୍ନ ଭୋଗ ସମୟ:'
                            : language === 'hi'
                            ? '🌅 दैनिक १२ लग्न भोग समय:'
                            : '🌅 Daily 12 Lagna Windows:'}
                        </span>
                        <span className="text-amber-400/90 text-[10px]">
                          {language === 'or'
                            ? 'ସୂର୍ଯ୍ୟୋଦୟରୁ ପରଦିନ ସୂର୍ଯ୍ୟୋଦୟ'
                            : language === 'hi'
                            ? 'सूर्योदय से अगले सूर्योदय तक'
                            : 'Sunrise to Next Sunrise'}
                        </span>
                      </div>

                      <div className="space-y-1.5 max-h-[380px] overflow-y-auto pr-1 cosmic-scrollbar">
                        {liveLagnas.map((lagna) => {
                          const isSthira = lagna.nature === 'sthira';
                          const isChara = lagna.nature === 'chara';
                          const isLiveLagna = Boolean(lagna.isCurrent && isSelectedToday);

                          return (
                            <div
                              key={lagna.index}
                              className={`p-2.5 rounded-xl border transition-all ${
                                isLiveLagna
                                  ? 'bg-amber-500/20 border-amber-400 shadow-md ring-1 ring-amber-400/50'
                                  : 'bg-cosmic-950/75 border-slate-800/80 hover:border-slate-700'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 mb-1">
                                <div className="flex items-center gap-2 min-w-0 flex-wrap">
                                  <span className="font-mono text-[10px] text-slate-400 w-6">
                                    #{formatNumber(lagna.index + 1)}
                                  </span>
                                  <span className="font-bold text-xs text-white">
                                    {lagna[language === 'or' ? 'rashiNameOr' : language === 'hi' ? 'rashiNameHi' : 'rashiNameEn']}{' '}
                                    {language === 'or' ? 'ଲଗ୍ନ' : language === 'hi' ? 'लग्न' : 'Lagna'}
                                  </span>
                                  <span className="text-[10px] text-slate-400">
                                    ({lagna[language === 'or' ? 'lordOr' : language === 'hi' ? 'lordHi' : 'lordEn']})
                                  </span>
                                  {isLiveLagna && (
                                    <span className="text-[9px] px-1.5 py-0.5 bg-amber-500 text-cosmic-950 font-black rounded-full tracking-wider animate-pulse">
                                      {language === 'or' ? 'ସକ୍ରିୟ' : language === 'hi' ? 'सक्रिय' : 'Live'}
                                    </span>
                                  )}
                                </div>

                                <span
                                  className={`text-[9px] px-2 py-0.5 rounded-full font-bold border flex-shrink-0 ${
                                    isSthira
                                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                      : isChara
                                      ? 'bg-sky-500/20 text-sky-300 border-sky-500/40'
                                      : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                                  }`}
                                >
                                  {getNatureText(lagna.nature)} • {getElementText(lagna.elementOr)}
                                </span>
                              </div>

                              <div className="flex items-center justify-between text-[10.5px] text-slate-300">
                                <span className="font-mono text-amber-300">
                                  ⏰ {language === 'or'
                                    ? lagna.timeRangeOr
                                    : language === 'hi'
                                    ? formatOdiaTimeWindow(lagna.startMinutes, lagna.endMinutes).hi
                                    : lagna.timeRangeEn}
                                </span>
                                <span className="text-[10px] text-slate-400">
                                  {language === 'or' ? 'ଅବଧି:' : language === 'hi' ? 'अवधि:' : 'Duration:'}{' '}
                                  {formatNumber(lagna.durationMinutes)}{' '}
                                  {language === 'or' ? 'ମିନିଟ୍' : language === 'hi' ? 'मिनट' : 'min'}
                                </span>
                              </div>

                              <div className="text-[9.5px] text-slate-400 mt-1 leading-relaxed">
                                {localizeLagnaDetails(lagna, language).suitability}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Traditional Shastra Guideline Card */}
                    <div className="p-2.5 rounded-2xl bg-amber-950/25 border border-amber-500/30 text-[10.5px] text-amber-200/90 leading-relaxed space-y-1">
                      <span className="font-bold text-amber-300 block">
                        {language === 'or'
                          ? '📜 ଜ୍ୟୋତିଷ ଶାସ୍ତ୍ର ନିୟମ:'
                          : language === 'hi'
                          ? '📜 ज्योतिष शास्त्र नियम:'
                          : '📜 Classical Lagna Selection Rule:'}
                      </span>
                      <p>
                        {language === 'or'
                          ? 'ବିବାହ, ଗୃହପ୍ରବେଶ ଓ ସ୍ଥାୟୀ ପ୍ରତିଷ୍ଠା ପାଇଁ ସ୍ଥିର ଲଗ୍ନ (ବୃଷ, ସିଂହ, ବିଛା, କୁମ୍ଭ) ସର୍ବୋତ୍ତମ। ଯାତ୍ରା ଓ ବାହନ ପାଇଁ ଚର ଲଗ୍ନ ତଥା ବ୍ରତଘର ଓ ବିଦ୍ୟାରମ୍ଭ ପାଇଁ ଦ୍ୱିସ୍ୱଭାବ ଲଗ୍ନ ଶୁଭ।'
                          : language === 'hi'
                          ? 'विवाह, गृहप्रवेश एवं स्थायी प्रतिष्ठा के लिए स्थिर लग्न (वृष, सिंह, वृश्चिक, कुम्भ) सर्वश्रेष्ठ हैं। यात्रा हेतु चर लग्न और उपनयन-विद्यारंभ हेतु द्विस्वभाव लग्न शुभ माने जाते हैं।'
                          : 'Fixed (Sthira) Lagnas — Vrisha, Simha, Vrischika, Kumbha — are ideal for weddings and housewarming. Chara suits travel; Dwiswabhava suits learning rites.'}
                      </p>
                    </div>
                  </div>
                );
              })()}

              {/* TAB 5: RASHI GHATA CHAKRA & CHANDRASHTAMA + 3D SHIELD */}
              {inspectorTab === 'ghata' && (() => {
                const translateGhataTithis = (tithiStrOr: string) => {
                  if (language === 'or') return tithiStrOr;
                  const tithiMapHi: Record<string, string> = {
                    'ପ୍ରତିପଦ': 'प्रतिपदा',
                    'ପ୍ରତିପଦା': 'प्रतिपदा',
                    'ଦ୍ୱିତୀୟା': 'द्वितीया',
                    'ତୃତୀୟା': 'तृतीया',
                    'ଚତୁର୍ଥୀ': 'चतुर्थी',
                    'ପଞ୍ଚମୀ': 'पञ्चमी',
                    'ଷଷ୍ଠୀ': 'षष्ठी',
                    'ସପ୍ତମୀ': 'सप्तमी',
                    'ଅଷ୍ଟମୀ': 'अष्टमी',
                    'ନବମୀ': 'नवमी',
                    'ଦଶମୀ': 'दशमी',
                    'ଏକାଦଶୀ': 'एकादशी',
                    'ଦ୍ୱାଦଶୀ': 'द्वादशी',
                    'ତ୍ରୟୋଦଶୀ': 'त्रयोदशी',
                    'ଚତୁର୍ଦ୍ଦଶୀ': 'चतुर्दशी',
                    'ପୂର୍ଣ୍ଣିମା': 'पूर्णिमा',
                    'ଅମାବାସ୍ୟା': 'अमावस्या',
                    '(ନନ୍ଦା)': '(नन्दा)',
                    '(ଭଦ୍ରା)': '(भद्रा)',
                    '(ଜୟା)': '(जया)',
                    '(ରିକ୍ତା)': '(रिक्ता)',
                    '(ପୂର୍ଣ୍ଣା)': '(पूर्णा)'
                  };
                  const tithiMapEn: Record<string, string> = {
                    'ପ୍ରତିପଦ': 'Pratipada',
                    'ପ୍ରତିପଦା': 'Pratipada',
                    'ଦ୍ୱିତୀୟା': 'Dwitiya',
                    'ତୃତୀୟା': 'Tritiya',
                    'ଚତୁର୍ଥୀ': 'Chaturthi',
                    'ପଞ୍ଚମୀ': 'Panchami',
                    'ଷଷ୍ଠୀ': 'Shashthi',
                    'ସପ୍ତମୀ': 'Saptami',
                    'ଅଷ୍ଟମୀ': 'Ashtami',
                    'ନବମୀ': 'Navami',
                    'ଦଶମୀ': 'Dashami',
                    'ଏକାଦଶୀ': 'Ekadashi',
                    'ଦ୍ୱାଦଶୀ': 'Dwadashi',
                    'ତ୍ରୟୋଦଶୀ': 'Trayodashi',
                    'ଚତୁର୍ଦ୍ଦଶୀ': 'Chaturdashi',
                    'ପୂର୍ଣ୍ଣିମା': 'Purnima',
                    'ଅମାବାସ୍ୟା': 'Amavasya',
                    '(ନନ୍ଦା)': '(Nanda)',
                    '(ଭଦ୍ରା)': '(Bhadra)',
                    '(ଜୟା)': '(Jaya)',
                    '(ରିକ୍ତା)': '(Rikta)',
                    '(ପୂର୍ଣ୍ଣା)': '(Purna)'
                  };
                  const dict = language === 'hi' ? tithiMapHi : tithiMapEn;
                  return tithiStrOr
                    .split(/[,،\s]+/)
                    .filter(Boolean)
                    .map((tok) => dict[tok] || tok)
                    .join(', ');
                };

                return (
                  <div className="space-y-3 text-xs text-slate-300 animate-in fade-in duration-200">
                    {/* Interactive 3D Rashi Ghata Chakra Ring */}
                    <GhataChakraShield3D
                      ghataList={selectedDayInfo.ghataChakra || []}
                      selectedRashiIdx={selectedGhataRashiIdx}
                      onSelectRashi={setSelectedGhataRashiIdx}
                      language={language}
                    />

                    <div>
                      <label className="text-[11px] text-amber-300 font-bold block mb-1.5">
                        {language === 'or'
                          ? '👉 ଆପଣଙ୍କ ଜନ୍ମ ରାଶି ଚୟନ କରନ୍ତୁ:'
                          : language === 'hi'
                          ? '👉 अपनी जन्म राशि चुनें:'
                          : '👉 Select Your Janma Rashi:'}
                      </label>
                      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-1.5">
                        {(selectedDayInfo.ghataChakra || []).map((r) => (
                          <button
                            key={r.rashiIdx}
                            type="button"
                            onClick={() => setSelectedGhataRashiIdx(r.rashiIdx)}
                            className={`py-1.5 px-1 rounded-xl text-center font-bold text-xs transition-all cursor-pointer touch-manipulation active:scale-95 ${
                              selectedGhataRashiIdx === r.rashiIdx
                                ? 'bg-gradient-to-b from-amber-500/35 to-amber-600/30 text-amber-200 border border-amber-400/80 shadow-[0_6px_14px_rgba(245,158,11,0.25)] font-black'
                                : 'bg-cosmic-950/80 border border-slate-800 text-slate-300 hover:border-slate-700'
                            }`}
                          >
                            <span>{r[language === 'or' ? 'rashiNameOr' : language === 'hi' ? 'rashiNameHi' : 'rashiNameEn']}</span>
                            {r.isChandrashtama && (
                              <span className="block text-[8px] text-rose-400 font-normal">
                                {language === 'or' ? 'ଚନ୍ଦ୍ରାଷ୍ଟମ' : language === 'hi' ? 'चंद्राष्टम' : '8th Moon'}
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Selected Rashi Verdict Banner */}
                    {(() => {
                      const rashiInfo = selectedDayInfo.ghataChakra?.[selectedGhataRashiIdx];
                      if (!rashiInfo) return null;

                      const ghataI18n = getGhataItemI18n(
                        rashiInfo,
                        isSelectedToday,
                        selectedDayInfo.panjika.muhurtas.abhijit.isAuspicious !== false,
                        isOdishaState
                      );
                      const isChandra = rashiInfo.isChandrashtama;
                      const isVara = rashiInfo.isGhataVara;
                      const rashiTitle = rashiInfo[language === 'or' ? 'rashiNameOr' : language === 'hi' ? 'rashiNameHi' : 'rashiNameEn'];

                      return (
                        <div className="space-y-2.5">
                          <div
                            className={`p-3.5 rounded-2xl border space-y-2 shadow-lg ${
                              isChandra && isVara
                                ? 'bg-rose-950/45 border-rose-500/60 text-rose-200'
                                : isChandra
                                ? 'bg-rose-950/35 border-rose-500/50 text-rose-200'
                                : isVara
                                ? 'bg-amber-950/35 border-amber-500/50 text-amber-200'
                                : 'bg-emerald-950/35 border-emerald-500/45 text-emerald-200'
                            }`}
                          >
                            <div className="flex items-center gap-2 font-bold text-sm">
                              {isChandra ? (
                                <ShieldAlert className="w-5 h-5 text-rose-400 flex-shrink-0 animate-pulse" />
                              ) : isVara ? (
                                <AlertCircle className="w-5 h-5 text-amber-400 flex-shrink-0" />
                              ) : (
                                <CheckCircle className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                              )}
                              <span>
                                {rashiTitle} {language === 'or' ? 'ରାଶି:' : language === 'hi' ? 'राशि:' : 'Rashi:'}{' '}
                                {ghataI18n.status[language]}
                              </span>
                            </div>

                            <p className="text-[11px] leading-relaxed opacity-90">
                              {isChandra
                                ? (language === 'or'
                                    ? (isSelectedToday
                                        ? 'ଆଜି ଚନ୍ଦ୍ର ଆପଣଙ୍କ ରାଶିରୁ ଅଷ୍ଟମ ଭାବରେ ସ୍ଥିତ। ମାନସିକ ଅଶାନ୍ତି, କାର୍ଯ୍ୟରେ ବାଧା ଓ ଦୁର୍ଘଟଣାର ଆଶଙ୍କା ଥାଏ। ନୂତନ ଚୁକ୍ତି କିମ୍ବା ବଡ଼ ଆର୍ଥିକ ନିବେଶରୁ ବିରତ ରୁହନ୍ତୁ।'
                                        : 'ଏହି ଦିନ ଚନ୍ଦ୍ର ଆପଣଙ୍କ ରାଶିରୁ ଅଷ୍ଟମ ଭାବରେ ସ୍ଥିତ। ମାନସିକ ଅଶାନ୍ତି, କାର୍ଯ୍ୟରେ ବାଧା ଓ ଦୁର୍ଘଟଣାର ଆଶଙ୍କା ଥାଏ। ନୂତନ ଚୁକ୍ତି କିମ୍ବା ବଡ଼ ଆର୍ଥିକ ନିବେଶରୁ ବିରତ ରୁହନ୍ତୁ।')
                                    : language === 'hi'
                                    ? (isSelectedToday
                                        ? 'आज चंद्रमा आपकी राशि से अष्टम भाव में स्थित है। मानसिक तनाव व कार्य में अवरोध संभव है — नए अनुबंध और बड़े निवेश टालें।'
                                        : 'इस दिन चंद्रमा आपकी राशि से अष्टम भाव में स्थित है। मानसिक तनाव व कार्य में अवरोध संभव है — नए अनुबंध और बड़े निवेश टालें।')
                                    : (isSelectedToday
                                        ? 'Transit Moon is in your 8th house today (Chandrashtama). Exercise calm and postpone major financial deals or new contracts.'
                                        : 'Transit Moon is in your 8th house on this date (Chandrashtama). Exercise calm and postpone major financial deals or new contracts.'))
                                : isVara
                                ? (language === 'or'
                                    ? `${isSelectedToday ? 'ଆଜି' : 'ଏହି ଦିନ'} ଆପଣଙ୍କ ରାଶି ପାଇଁ ଘାତବାର (${ghataI18n.vara.or})। ଯାତ୍ରା ଓ ମହତ୍ତ୍ୱପୂର୍ଣ୍ଣ କାର୍ଯ୍ୟରେ ସାବଧାନତା ଅବଲମ୍ବନ କରନ୍ତୁ।`
                                    : language === 'hi'
                                    ? `${isSelectedToday ? 'आज' : 'इस दिन'} आपकी राशि के लिए घातवार (${ghataI18n.vara.hi}) है। यात्रा एवं महत्वपूर्ण कार्यों में सावधानी रखें।`
                                    : `${isSelectedToday ? 'Today is' : 'This date is'} Ghata Vaara (${ghataI18n.vara.en}) for your Rashi. Exercise caution during travel and important negotiations.`)
                                : (language === 'or'
                                    ? `${isSelectedToday ? 'ଆଜି' : 'ଏହି ଦିନ'} କୌଣସି ଚନ୍ଦ୍ରାଷ୍ଟମ କିମ୍ବା ଘାତବାର ଦୋଷ ନାହିଁ। ଆପଣ ଶୁଦ୍ଧ ମନରେ ଶୁଭ କାର୍ଯ୍ୟ, ଯାତ୍ରା ଓ ବ୍ୟବସାୟିକ କାରବାର କରିପାରିବେ।`
                                    : language === 'hi'
                                    ? `${isSelectedToday ? 'आज' : 'इस दिन'} कोई चंद्राष्टम या घातवार दोष नहीं है। आप शांत मन से शुभ कार्य, यात्रा और व्यापार कर सकते हैं।`
                                    : `No Chandrashtama or Ghata Vaara affliction ${isSelectedToday ? 'today' : 'on this date'}. Auspicious for positive work, travel, and daily ventures.`)}
                            </p>

                            <div className="p-2.5 rounded-xl bg-black/40 border border-white/10 text-[11px] space-y-0.5">
                              <span className="font-bold text-amber-300">
                                {language === 'or'
                                  ? '🕉️ ଶାସ୍ତ୍ରୋକ୍ତ ପ୍ରତିକାର: '
                                  : language === 'hi'
                                  ? '🕉️ शास्त्रोक्त उपाय: '
                                  : '🕉️ Shastric Remedy: '}
                              </span>
                              <span className="text-slate-200">{ghataI18n.remedy[language]}</span>
                            </div>
                          </div>

                          {/* Detailed Injunctions Checklist */}
                          <div className="p-3 rounded-2xl bg-cosmic-950/85 border border-slate-800 space-y-2 shadow-xs">
                            <div className="font-bold text-slate-200 text-xs border-b border-slate-800/80 pb-1.5 flex items-center justify-between gap-2">
                              <span>
                                {rashiTitle}{' '}
                                {language === 'or'
                                  ? 'ରାଶିର ଶାସ୍ତ୍ରୀୟ ଘାତ ନିର୍ଣ୍ଣୟ:'
                                  : language === 'hi'
                                  ? 'राशि का शास्त्रीय घात निर्णय:'
                                  : 'Classical Ghata Assessment:'}
                              </span>
                              <span className="text-[10px] text-amber-400 shrink-0">
                                {selectedPanjika[language === 'or' ? 'nameOr' : language === 'hi' ? 'nameHi' : 'nameEn']}
                              </span>
                            </div>

                            <div className="grid grid-cols-2 gap-2 text-[11px]">
                              <div className="p-2 rounded-xl bg-black/35 border border-slate-800/60">
                                <span className="text-slate-400 block text-[10px]">
                                  {language === 'or' ? 'ଘାତ ବାର:' : language === 'hi' ? 'घात वार:' : 'Ghata Day:'}
                                </span>
                                <span className="font-semibold text-slate-200">{ghataI18n.vara[language]}</span>
                                <span className="block text-[9px] mt-0.5 font-bold">
                                  {rashiInfo.isGhataVara
                                    ? (language === 'or'
                                        ? (isSelectedToday ? '⚠️ ଆଜି ପଡ଼ିଛି' : '⚠️ ଏହି ଦିନ ପଡ଼ିଛି')
                                        : language === 'hi'
                                        ? (isSelectedToday ? '⚠️ आज सक्रिय' : '⚠️ इस दिन सक्रिय')
                                        : (isSelectedToday ? '⚠️ Active Today' : '⚠️ Active'))
                                    : (language === 'or'
                                        ? (isSelectedToday ? '✅ ଆଜି ନାହିଁ' : '✅ ନାହିଁ')
                                        : language === 'hi'
                                        ? (isSelectedToday ? '✅ आज नहीं' : '✅ नहीं')
                                        : '✅ Clear')}
                                </span>
                              </div>
                              <div className="p-2 rounded-xl bg-black/35 border border-slate-800/60">
                                <span className="text-slate-400 block text-[10px]">
                                  {language === 'or' ? 'ଚନ୍ଦ୍ରାଷ୍ଟମ (୮ମ ଚନ୍ଦ୍ର):' : language === 'hi' ? 'चंद्राष्टम (अष्टम चंद्र):' : 'Chandrashtama (8th Moon):'}
                                </span>
                                <span className="font-semibold text-slate-200">
                                  {rashiInfo.isChandrashtama
                                    ? (language === 'or' ? 'ଅଷ୍ଟମ ସ୍ଥିତି' : language === 'hi' ? 'अष्टम स्थिति' : '8th House Transit')
                                    : (language === 'or' ? 'ଶୁଭ ସ୍ଥିତି' : language === 'hi' ? 'शुभ स्थिति' : 'Favorable Transit')}
                                </span>
                                <span className="block text-[9px] mt-0.5 font-bold">
                                  {rashiInfo.isChandrashtama
                                    ? (language === 'or'
                                        ? (isSelectedToday ? '⚠️ ଆଜି ଚନ୍ଦ୍ରାଷ୍ଟମ' : '⚠️ ଚନ୍ଦ୍ରାଷ୍ଟମ')
                                        : language === 'hi'
                                        ? (isSelectedToday ? '⚠️ आज चंद्राष्टम' : '⚠️ चंद्राष्टम')
                                        : '⚠️ Active')
                                    : (language === 'or' ? '✅ ନାହିଁ' : language === 'hi' ? '✅ नहीं' : '✅ Clear')}
                                </span>
                              </div>
                              <div className="p-2 rounded-xl bg-black/35 border border-slate-800/60">
                                <span className="text-slate-400 block text-[10px]">
                                  {language === 'or' ? 'ଘାତ ତିଥି:' : language === 'hi' ? 'घात तिथि:' : 'Ghata Tithi:'}
                                </span>
                                <span className="font-semibold text-slate-200">{translateGhataTithis(rashiInfo.ghataTithiNameOr)}</span>
                                <span className="block text-[9px] mt-0.5 font-bold">
                                  {rashiInfo.isGhataTithi
                                    ? (language === 'or'
                                        ? (isSelectedToday ? '⚠️ ଆଜି ଘାତ ତିଥି' : '⚠️ ଘାତ ତିଥି')
                                        : language === 'hi'
                                        ? (isSelectedToday ? '⚠️ आज घात तिथि' : '⚠️ घात तिथि')
                                        : '⚠️ Active')
                                    : (language === 'or' ? '✅ ନାହିଁ' : language === 'hi' ? '✅ नहीं' : '✅ Clear')}
                                </span>
                              </div>
                              <div className="p-2 rounded-xl bg-black/35 border border-slate-800/60">
                                <span className="text-slate-400 block text-[10px]">
                                  {language === 'or' ? 'ଘାତ ନକ୍ଷତ୍ର:' : language === 'hi' ? 'घात नक्षत्र:' : 'Ghata Nakshatra:'}
                                </span>
                                <span className="font-semibold text-slate-200">{ghataI18n.nak[language]}</span>
                                <span className="block text-[9px] mt-0.5 font-bold">
                                  {rashiInfo.isGhataNakshatra
                                    ? (language === 'or'
                                        ? (isSelectedToday ? '⚠️ ଆଜି ଘାତ ନକ୍ଷତ୍ର' : '⚠️ ଘାତ ନକ୍ଷତ୍ର')
                                        : language === 'hi'
                                        ? (isSelectedToday ? '⚠️ आज घात नक्षत्र' : '⚠️ घात नक्षत्र')
                                        : '⚠️ Active')
                                    : (language === 'or' ? '✅ ନାହିଁ' : language === 'hi' ? '✅ नहीं' : '✅ Clear')}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                );
              })()}

              {/* TAB 6: VEDIC SANKALPA & SACRED STOTRAS */}
              {inspectorTab === 'sankalpa' && (
                <div className="space-y-3.5 text-xs text-slate-300 animate-in fade-in duration-200">
                  {/* Mode Toggle: Sankalpa vs Stotras & Japa */}
                  <div className="flex items-center gap-1.5 p-1 bg-black/50 border border-slate-800 rounded-xl shadow-[inset_0_2px_6px_rgba(0,0,0,0.75)]">
                    <button
                      type="button"
                      onClick={() => setSankalpaMode('sankalpa')}
                      className={`flex-1 py-1.5 rounded-lg font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                        sankalpaMode === 'sankalpa'
                          ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-cosmic-950 shadow-md font-black'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <span>📜</span>
                      <span>{language === 'or' ? 'ବୈଦିକ ସଙ୍କଳ୍ପ ପାଠ' : language === 'hi' ? 'वैदिक संकल्प' : 'Vedic Sankalpa'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSankalpaMode('stotras')}
                      className={`flex-1 py-1.5 rounded-lg font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                        sankalpaMode === 'stotras'
                          ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-cosmic-950 shadow-md font-black'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <span>🕉️</span>
                      <span>{language === 'or' ? 'ସ୍ତୋତ୍ର ଓ ମନ୍ତ୍ର ଜପ' : language === 'hi' ? 'स्तोत्र एवं जप' : 'Stotra & Japa'}</span>
                    </button>
                  </div>

                  {sankalpaMode === 'sankalpa' ? (
                    <>
                      {/* Devotee Customization Inputs */}
                      <div className="p-3 rounded-2xl bg-cosmic-950/85 border border-slate-800 space-y-2.5 shadow-xs">
                        <div className="flex items-center justify-between text-xs font-bold text-amber-300 border-b border-slate-800 pb-1.5">
                          <span>
                            {language === 'or'
                              ? '🕉️ ଶ୍ରଦ୍ଧାଳୁ ତଥ୍ୟ'
                              : language === 'hi'
                              ? '🕉️ श्रद्धालु विवरण'
                              : '🕉️ Devotee Details'}
                          </span>
                          <span className="text-[10px] text-slate-400 font-normal">
                            {language === 'or' ? 'ସଙ୍କଳ୍ପ ପାଇଁ' : language === 'hi' ? 'संकल्प हेतु' : 'For Sankalpa'}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="text-[10px] text-slate-400 block mb-0.5">
                              {language === 'or' ? 'ଆପଣଙ୍କ ନାମ:' : language === 'hi' ? 'आपका नाम:' : 'Your Name:'}
                            </label>
                            <input
                              type="text"
                              value={sankalpaDevoteeName}
                              onChange={(e) => setSankalpaDevoteeName(e.target.value)}
                              placeholder={language === 'or' ? 'ନାମ ଲେଖନ୍ତୁ' : language === 'hi' ? 'नाम लिखें' : 'Enter name'}
                              className="w-full bg-black/50 border border-slate-700/80 rounded-lg px-2 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-amber-400 outline-none"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] text-slate-400 block mb-0.5">
                              {language === 'or' ? 'ଆପଣଙ୍କ ଗୋତ୍ର:' : language === 'hi' ? 'आपका गोत्र:' : 'Your Gotra:'}
                            </label>
                            <input
                              type="text"
                              value={sankalpaGotra}
                              onChange={(e) => setSankalpaGotra(e.target.value)}
                              placeholder={language === 'or' ? 'ଗୋତ୍ର ଲେଖନ୍ତୁ' : language === 'hi' ? 'गोत्र लिखें' : 'Enter Gotra'}
                              className="w-full bg-black/50 border border-slate-700/80 rounded-lg px-2 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-amber-400 outline-none"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="text-[10px] text-slate-400 block mb-0.5">
                            {language === 'or' ? 'ସଙ୍କଳ୍ପ ଉଦ୍ଦେଶ୍ୟ:' : language === 'hi' ? 'संकल्प उद्देश्य:' : 'Sankalpa Purpose:'}
                          </label>
                          <select
                            value={sankalpaPurpose}
                            onChange={(e) => setSankalpaPurpose(e.target.value)}
                            className="w-full bg-black/50 border border-slate-700/80 rounded-lg px-2 py-1.5 text-xs text-white outline-none focus:border-amber-400"
                          >
                            <option value="daily_puja">
                              {isOdishaState
                                ? language === 'or'
                                  ? 'ଦୈନିକ ନିତ୍ୟପୂଜା ଓ ଶ୍ରୀଜଗନ୍ନାଥ ପ୍ରୀତି'
                                  : language === 'hi'
                                  ? 'दैनिक नित्यपूजा एवं श्रीजगन्नाथ प्रीति'
                                  : 'Daily Nitya Puja & Lord Jagannath Devotion'
                                : language === 'or'
                                ? 'ଦୈନିକ ନିତ୍ୟପୂଜା ଓ ଈଶ୍ୱର ପ୍ରୀତି'
                                : language === 'hi'
                                ? 'दैनिक नित्यपूजा एवं ईश्वर प्रीति'
                                : 'Daily Nitya Puja & Divine Devotion'}
                            </option>
                            <option value="vrata">
                              {language === 'or'
                                ? 'ବ୍ରତ-ଉପବାସ ଉଦ୍ୟାପନ କର୍ମଣି'
                                : language === 'hi'
                                ? 'व्रत-उपवास उद्यापन कर्मणि'
                                : 'Vrata & Sacred Fast Observance'}
                            </option>
                            <option value="gruha_shanti">
                              {language === 'or'
                                ? 'ଗୃହ ଶାନ୍ତି, ସ୍ୱାସ୍ଥ୍ୟ ଓ ଐଶ୍ୱର୍ଯ୍ୟ ପ୍ରାପ୍ତି'
                                : language === 'hi'
                                ? 'गृह शांति, स्वास्थ्य एवं ऐश्वर्य प्राप्ति'
                                : 'Home Peace, Health & Prosperity'}
                            </option>
                            <option value="dana_dharma">
                              {language === 'or'
                                ? 'ଦାନ-ଧର୍ମ ଓ ପୂଣ୍ୟ ଲାଭାର୍ଥେ'
                                : language === 'hi'
                                ? 'दान-धर्म एवं पुण्य लाभार्थ'
                                : 'Charity, Dharma & Spiritual Merit'}
                            </option>
                            <option value="karya_siddhi">
                              {language === 'or'
                                ? 'ସର୍ବକାର୍ଯ୍ୟ ସିଦ୍ଧି ଓ ସଙ୍କଟ ମୋଚନ'
                                : language === 'hi'
                                ? 'सर्वकार्य सिद्धि एवं संकट मोचन'
                                : 'Success & Removal of Obstacles'}
                            </option>
                          </select>
                        </div>
                      </div>

                      {/* Sacred Sanskrit Sankalpa Box */}
                      {(() => {
                        const displayedSankalpaMantra =
                          language === 'hi'
                            ? currentSankalpa.sanskritMantraHi || currentSankalpa.sanskritMantra
                            : language === 'en'
                            ? currentSankalpa.sanskritMantraEn || currentSankalpa.explanationEn || currentSankalpa.sanskritMantra
                            : currentSankalpa.sanskritMantra;
                        const eraBadgeText = isOdishaState
                          ? language === 'or'
                            ? currentSankalpa.gajapatiAnka
                            : language === 'hi'
                            ? currentSankalpa.vikramSamvatHi || currentSankalpa.vikramSamvat
                            : currentSankalpa.vikramSamvatEn || currentSankalpa.vikramSamvat
                          : selectedDayInfo.regionalCalendar?.primaryEra[language] ||
                            (language === 'or'
                              ? currentSankalpa.vikramSamvat
                              : language === 'hi'
                              ? currentSankalpa.vikramSamvatHi || currentSankalpa.vikramSamvat
                              : currentSankalpa.vikramSamvatEn || currentSankalpa.vikramSamvat);

                        return (
                          <div className="p-3.5 rounded-2xl bg-gradient-to-br from-amber-950/35 via-cosmic-950 to-amber-950/20 border border-amber-500/45 space-y-2.5 shadow-[0_14px_32px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(253,230,138,0.12)]">
                            <div className="flex items-center justify-between border-b border-amber-500/30 pb-2 gap-2">
                              <span className="text-xs font-black text-amber-300 flex items-center gap-1.5">
                                <span>📜</span>
                                <span>
                                  {language === 'or'
                                    ? 'ଶାସ୍ତ୍ରୋକ୍ତ ବୈଦିକ ସଙ୍କଳ୍ପ ମନ୍ତ୍ର'
                                    : language === 'hi'
                                    ? 'शास्त्रोक्त वैदिक संकल्प मंत्र'
                                    : 'Traditional Vedic Sankalpa Mantra'}
                                </span>
                              </span>
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-mono border border-amber-500/40 shrink-0">
                                {eraBadgeText}
                              </span>
                            </div>

                            {/* Sanskrit Ritual Text */}
                            <div className="p-3 rounded-xl bg-black/60 border border-amber-500/20 font-serif text-[11px] text-amber-100 leading-relaxed max-h-48 overflow-y-auto">
                              {displayedSankalpaMantra}
                            </div>

                            {/* Explanation / Key Cosmic Identifiers */}
                            <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[10.5px] text-slate-300 leading-relaxed">
                              <strong className="text-amber-300 block mb-1">
                                {language === 'or' ? 'ଭାବାର୍ଥ:' : language === 'hi' ? 'संकल्प सार:' : 'Sankalpa Summary:'}
                              </strong>
                              {language === 'or'
                                ? currentSankalpa.odiaExplanation
                                : language === 'hi'
                                ? currentSankalpa.explanationHi ||
                                  `${currentSankalpa.vikramSamvatHi || currentSankalpa.vikramSamvat}, ${currentSankalpa.shakaSamvatHi || currentSankalpa.shakaSamvat}, ${selectedDayInfo.lunarMonthName.hi}, ${tTithiFromKey(selectedDayInfo.panjika.tithi.nameKey)}, ${tNakshatra(selectedDayInfo.panjika.nakshatra.nameKey)}, ${selectedCity.nameHi} स्थान पर पूजन संकल्प।`
                                : currentSankalpa.explanationEn ||
                                  `${selectedDayInfo.lunarMonthName.en}, ${tTithiFromKey(selectedDayInfo.panjika.tithi.nameKey)}, ${tNakshatra(selectedDayInfo.panjika.nakshatra.nameKey)} Nakshatra at ${selectedCity.nameEn} Kshetra.`}
                            </div>

                            {/* Action Buttons: Play Audio, Copy, Share */}
                            <div className="grid grid-cols-3 gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => toggleSankalpaAudio(displayedSankalpaMantra)}
                                className={`py-2 px-2 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-1 cursor-pointer active:scale-95 shadow-md ${
                                  isPlayingSankalpaAudio
                                    ? 'bg-rose-500 text-white animate-pulse'
                                    : 'bg-gradient-to-r from-amber-500 to-amber-600 text-cosmic-950 hover:brightness-110'
                                }`}
                              >
                                {isPlayingSankalpaAudio ? (
                                  <>
                                    <VolumeX className="w-3.5 h-3.5" />
                                    <span>{language === 'or' ? 'ବନ୍ଦ କରନ୍ତୁ' : language === 'hi' ? 'रुकें' : 'Stop'}</span>
                                  </>
                                ) : (
                                  <>
                                    <Volume2 className="w-3.5 h-3.5" />
                                    <span>{language === 'or' ? 'ଶୁଣନ୍ତୁ' : language === 'hi' ? 'सुनें' : 'Audio'}</span>
                                  </>
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    await navigator.clipboard?.writeText(displayedSankalpaMantra);
                                    showCalendarToast(
                                      language === 'or'
                                        ? 'ସଙ୍କଳ୍ପ ମନ୍ତ୍ର କପି ହୋଇଛି'
                                        : language === 'hi'
                                        ? 'संकल्प मंत्र कॉपी हो गया'
                                        : 'Sankalpa copied',
                                      3000
                                    );
                                  } catch {
                                    showCalendarToast(
                                      language === 'or'
                                        ? 'କପି କରିବାରେ ତ୍ରୁଟି'
                                        : language === 'hi'
                                        ? 'कॉपी विफल रहा'
                                        : 'Failed to copy',
                                      2500
                                    );
                                  }
                                }}
                                className="py-2 px-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-bold text-xs transition-all flex items-center justify-center gap-1 cursor-pointer active:scale-95"
                              >
                                <Copy className="w-3.5 h-3.5 text-amber-300" />
                                <span>{language === 'or' ? 'କପି କରନ୍ତୁ' : language === 'hi' ? 'कॉपी' : 'Copy'}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  const shareText =
                                    language === 'or'
                                      ? `🌟 ପବିତ୍ର ବୈଦିକ ସଙ୍କଳ୍ପ 🌟\n\n${displayedSankalpaMantra}\n\n📍 ଦିବ୍ୟଜ୍ୟୋତି ବୈଦିକ କ୍ୟାଲେଣ୍ଡର ${formatNumber(currentYear)}`
                                      : language === 'hi'
                                      ? `🌟 पावन वैदिक संकल्प 🌟\n\n${displayedSankalpaMantra}\n\n📍 दिव्यज्योति वैदिक पंचांग ${formatNumber(currentYear)}`
                                      : `🌟 Sacred Vedic Sankalpa 🌟\n\n${displayedSankalpaMantra}\n\n📍 DivyaJyoti Vedic Almanac ${currentYear}`;
                                  window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`, '_blank', 'noopener,noreferrer');
                                }}
                                className="py-2 px-2 rounded-xl bg-emerald-600/30 hover:bg-emerald-600/40 border border-emerald-500/50 text-emerald-300 font-bold text-xs transition-all flex items-center justify-center gap-1 cursor-pointer active:scale-95"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                <span>WhatsApp</span>
                              </button>
                            </div>
                          </div>
                        );
                      })()}
                    </>
                  ) : (
                    /* STOTRAS & JAPA MALA SUITE */
                    <div className="space-y-3.5">
                      {/* Stotra Selector Pills — 3D */}
                      <div className="grid grid-cols-2 gap-2">
                        {VEDIC_STOTRA_LIST.filter(s => isOdishaState || !s.odishaOnly).map(stotra => (
                          <button
                            key={stotra.id}
                            type="button"
                            onClick={() => {
                              setSelectedStotraId(stotra.id);
                              setCurrentJapaCount(0);
                              if (isPlayingSankalpaAudio) {
                                window.speechSynthesis?.cancel();
                                setIsPlayingSankalpaAudio(false);
                              }
                            }}
                            style={{ transformStyle: 'preserve-3d', transition: 'transform .2s, box-shadow .2s, border-color .2s' }}
                            onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.transform = 'perspective(500px) translateZ(5px)'; }}
                            onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.transform = 'perspective(500px)'; }}
                            className={`p-2.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col gap-0.5 ${
                              selectedStotraId === stotra.id
                                ? 'bg-gradient-to-br from-amber-500/30 to-amber-700/20 border-amber-300 text-amber-100 shadow-lg shadow-amber-500/20 font-bold'
                                : 'bg-cosmic-950/60 border-slate-800 text-slate-400 hover:text-amber-100 hover:border-amber-500/40'
                            }`}
                          >
                            <span className="text-xs font-bold truncate w-full">
                              {language === 'or' ? stotra.nameOr : language === 'hi' ? stotra.nameHi : stotra.nameEn}
                            </span>
                            <span className="text-[9px] text-slate-400 truncate w-full">
                              {language === 'or' ? stotra.composerOr : language === 'hi' ? stotra.composerHi : stotra.composerEn}
                            </span>
                          </button>
                        ))}
                      </div>

                      {/* Selected Stotra Details & Japa Mala Counter */}
                      {(() => {
                        const visibleStotras = VEDIC_STOTRA_LIST.filter(s => isOdishaState || !s.odishaOnly);
                        const activeStotra = visibleStotras.find(s => s.id === selectedStotraId) || visibleStotras[0];
                        const getVerseText = (v: { textOr: string; textHi: string; textEn: string }) =>
                          language === 'or' ? v.textOr : language === 'hi' ? v.textHi : v.textEn;
                        const fullTextToRecite = activeStotra.verses.map(getVerseText).join('\n\n');
                        const isTargetReached = currentJapaCount >= japaTarget && currentJapaCount > 0;

                        return (
                          <div className="space-y-3">
                            {/* Japa Mala Counter Card — Premium 3D */}
                            <div className="relative p-4 sm:p-5 rounded-3xl bg-gradient-to-br from-amber-950/50 via-cosmic-950 to-amber-900/25 border border-amber-400/50 shadow-[0_20px_50px_-12px_rgba(245,158,11,0.35)] space-y-4 overflow-hidden">
                              {/* ambient glow */}
                              <div className="pointer-events-none absolute -top-16 -right-10 w-48 h-48 rounded-full bg-amber-500/10 blur-3xl" />
                              <div className="pointer-events-none absolute -bottom-16 -left-10 w-48 h-48 rounded-full bg-orange-500/10 blur-3xl" />
                              {/* Header */}
                              <div className="relative flex items-center justify-between border-b border-amber-500/20 pb-3">
                                <div className="flex items-center gap-2.5">
                                  <span className="text-2xl drop-shadow-[0_0_8px_rgba(251,191,36,0.6)]">📿</span>
                                  <div>
                                    <span className="font-black text-sm bg-gradient-to-r from-amber-200 to-amber-400 bg-clip-text text-transparent tracking-wide">
                                      {language === 'or' ? 'ଜପ ମାଳା ଓ ସଂଖ୍ୟା ଗଣନା' : language === 'hi' ? 'जाप माला एवं संख्या गणना' : 'Japa Mala Counter'}
                                    </span>
                                    <span className="block text-[10px] text-slate-400">
                                      {language === 'or' ? 'ମନୋନୀତ ଲକ୍ଷ୍ୟ ଅନୁସାରେ ନିତ୍ୟ ଜପ କରନ୍ତୁ' : language === 'hi' ? 'चुने लक्ष्य अनुसार नित्य जाप करें' : 'Chant along with mala beads'}
                                    </span>
                                  </div>
                                </div>

                                {/* Reset Button */}
                                <button
                                  type="button"
                                  onClick={() => setCurrentJapaCount(0)}
                                  className="px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-rose-500/20 text-[10px] text-slate-300 hover:text-rose-200 border border-white/10 hover:border-rose-400/40 flex items-center gap-1 cursor-pointer transition-all"
                                >
                                  <RotateCcw className="w-3 h-3" />
                                  <span>{language === 'or' ? 'ପୁନଃ ସେଟ୍' : language === 'hi' ? 'रीसेट' : 'Reset'}</span>
                                </button>
                              </div>

                              {/* Target Selector Pills — 3D */}
                              <div className="relative space-y-1.5">
                                <span className="text-[10px] text-amber-200/70 block font-bold tracking-wide uppercase">
                                  {language === 'or' ? 'ଜପ ଲକ୍ଷ୍ୟ ନିର୍ଦ୍ଧାରଣ କରନ୍ତୁ:' : language === 'hi' ? 'जाप लक्ष्य निर्धारित करें:' : 'Select Target Repetitions:'}
                                </span>
                                <div className="flex items-center gap-2 flex-wrap">
                                  {[1, 3, 11, 21, 108].map(target => (
                                    <button
                                      key={target}
                                      type="button"
                                      onClick={() => setJapaTarget(target)}
                                      style={{ transformStyle: 'preserve-3d', transition: 'transform .2s, box-shadow .2s, background .2s' }}
                                      onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.transform = 'perspective(400px) translateZ(6px)'; }}
                                      onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.transform = 'perspective(400px)'; }}
                                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                                        japaTarget === target
                                          ? 'bg-gradient-to-b from-amber-300 to-amber-500 text-cosmic-950 border-amber-200 shadow-lg shadow-amber-500/40 font-black'
                                          : 'bg-black/40 text-slate-300 border-slate-700/80 hover:border-amber-400/60 hover:text-amber-200'
                                      }`}
                                    >
                                      {target === 108 ? `📿 ${formatNumber(target)} (${language === 'or' ? 'ମହାଜପ' : language === 'hi' ? 'महाजप' : 'Mahajap'})` : `${formatNumber(target)}×`}
                                    </button>
                                  ))}
                                </div>
                              </div>

                              {/* ===== 3D Mala Bead Ring + Counter ===== */}
                              <div className="flex flex-col items-center gap-3 py-1">
                                <div className="relative" style={{ perspective: '700px' }}>
                                  <div className="relative" style={{ transformStyle: 'preserve-3d', transform: 'rotateX(10deg)' }}>
                                    <svg width="230" height="230" viewBox="0 0 230 230" className="drop-shadow-[0_12px_32px_rgba(217,119,6,0.35)]">
                                      <defs>
                                        <linearGradient id={`malaRingGrad_${malaUid}`} x1="0%" y1="0%" x2="100%" y2="100%">
                                          <stop offset="0%" stopColor="#f59e0b" /><stop offset="50%" stopColor="#fbbf24" /><stop offset="100%" stopColor="#f97316" />
                                        </linearGradient>
                                        <radialGradient id={`malaCenterGlow_${malaUid}`} cx="50%" cy="50%" r="50%">
                                          <stop offset="0%" stopColor="rgba(251,191,36,0.28)" /><stop offset="100%" stopColor="rgba(0,0,0,0)" />
                                        </radialGradient>
                                        <filter id={`malaBeadGlow_${malaUid}`} x="-60%" y="-60%" width="220%" height="220%">
                                          <feGaussianBlur stdDeviation="2.2" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
                                        </filter>
                                      </defs>
                                      <circle cx="115" cy="115" r="66" fill={`url(#malaCenterGlow_${malaUid})`} />
                                      <circle cx="115" cy="115" r="96" fill="none" stroke="#1e293b" strokeWidth="6" />
                                      <circle cx="115" cy="115" r="96" fill="none" stroke={`url(#malaRingGrad_${malaUid})`} strokeWidth="6" strokeLinecap="round"
                                        strokeDasharray={2 * Math.PI * 96}
                                        strokeDashoffset={2 * Math.PI * 96 * (1 - Math.min(1, currentJapaCount / japaTarget))}
                                        transform="rotate(-90 115 115)"
                                        style={{ transition: 'stroke-dashoffset .6s ease' }} />
                                      {Array.from({ length: Math.min(japaTarget, 108) }).map((_, i) => {
                                        const ang = (-90 + (i / japaTarget) * 360) * Math.PI / 180;
                                        const filled = i < currentJapaCount;
                                        return <circle key={i} cx={115 + 80 * Math.cos(ang)} cy={115 + 80 * Math.sin(ang)}
                                          r={filled ? 4.2 : 2.6} fill={filled ? '#fbbf24' : '#334155'}
                                          filter={filled ? `url(#malaBeadGlow_${malaUid})` : undefined}
                                          style={{ transition: 'r .25s ease, fill .25s ease' }} />;
                                      })}
                                    </svg>
                                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                                      <span className="text-5xl font-black text-amber-300 font-mono leading-none"
                                        style={{ textShadow: '0 2px 0 #78350f, 0 6px 16px rgba(0,0,0,0.7)' }}>
                                        {formatNumber(currentJapaCount)}
                                      </span>
                                      <span className="text-xs text-slate-400 font-mono mt-1">/ {formatNumber(japaTarget)}</span>
                                      {isTargetReached && (
                                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/40 mt-1.5 animate-bounce">
                                          {language === 'or' ? '🎉 ସମ୍ପୂର୍ଣ୍ଣ!' : language === 'hi' ? '🎉 पूर्ण!' : '🎉 Completed!'}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setCurrentJapaCount(prev => prev + 1);
                                    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
                                      try { (navigator as any).vibrate(30); } catch (_) {}
                                    }
                                  }}
                                  className="w-full px-4 py-3 rounded-2xl bg-gradient-to-b from-amber-400 to-amber-600 text-cosmic-950 font-black text-sm shadow-lg shadow-amber-500/30 active:scale-95 hover:brightness-110 transition-all cursor-pointer flex items-center justify-center gap-2 border-t border-amber-300/60"
                                >
                                  <span className="text-lg">📿</span>
                                  <span>{language === 'or' ? '+୧ ଜପ କରନ୍ତୁ' : language === 'hi' ? '+१ जाप करें' : '+1 Chant'}</span>
                                </button>
                              </div>
                            </div>

                            {/* Sacred Stotra Verses Content — Premium */}
                            <div className="relative p-4 rounded-3xl bg-gradient-to-b from-cosmic-900/80 to-cosmic-950/90 border border-amber-500/20 shadow-xl space-y-3">
                              <div className="border-b border-amber-500/20 pb-2.5">
                                <div className="flex items-center justify-between gap-2">
                                  <h4 className="font-black text-sm bg-gradient-to-r from-amber-200 to-amber-400 bg-clip-text text-transparent">
                                    {language === 'or' ? activeStotra.nameOr : language === 'hi' ? activeStotra.nameHi : activeStotra.nameEn}
                                  </h4>
                                  <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 font-bold whitespace-nowrap">
                                    {language === 'or' ? activeStotra.composerOr : language === 'hi' ? activeStotra.composerHi : activeStotra.composerEn}
                                  </span>
                                </div>
                                <p className="text-[11px] text-slate-400 mt-1">
                                  {language === 'or' ? activeStotra.summaryOr : language === 'hi' ? activeStotra.summaryHi : activeStotra.summaryEn}
                                </p>
                              </div>

                              {/* Verses List — 3D hover */}
                              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                                {activeStotra.verses.map(v => (
                                  <div
                                    key={v.num}
                                    style={{ transformStyle: 'preserve-3d', transition: 'transform .2s, box-shadow .2s, border-color .2s' }}
                                    onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.transform = 'perspective(600px) translateZ(4px)'; }}
                                    onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.transform = 'perspective(600px)'; }}
                                    className="p-3 rounded-2xl bg-black/50 border border-slate-800/80 hover:border-amber-500/40 hover:shadow-lg hover:shadow-amber-500/10 font-serif text-xs text-amber-100 leading-relaxed space-y-1"
                                  >
                                    <div className="flex items-center justify-between text-[10px] text-amber-500/70 border-b border-slate-800/60 pb-1 font-sans font-bold">
                                      <span>
                                        {language === 'or' ? 'ଶ୍ଳୋକ' : language === 'hi' ? 'श्लोक' : 'Verse'} {formatNumber(v.num)}
                                      </span>
                                    </div>
                                    <div className="whitespace-pre-line pt-1 text-[11px]">
                                      {getVerseText(v)}
                                    </div>
                                  </div>
                                ))}
                              </div>

                              {/* Action Buttons: Audio recitation, Copy, WhatsApp */}
                              <div className="grid grid-cols-3 gap-2 pt-1">
                                <button
                                  type="button"
                                  onClick={() => toggleSankalpaAudio(fullTextToRecite)}
                                  className={`py-2 px-2 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-1 cursor-pointer active:scale-95 shadow-md ${
                                    isPlayingSankalpaAudio
                                      ? 'bg-rose-500 text-white animate-pulse'
                                      : 'bg-gradient-to-r from-amber-500 to-amber-600 text-cosmic-950 hover:brightness-110'
                                  }`}
                                >
                                  {isPlayingSankalpaAudio ? (
                                    <>
                                      <VolumeX className="w-3.5 h-3.5" />
                                      <span>{language === 'or' ? 'ବନ୍ଦ କରନ୍ତୁ' : language === 'hi' ? 'रुकें' : 'Stop'}</span>
                                    </>
                                  ) : (
                                    <>
                                      <Volume2 className="w-3.5 h-3.5" />
                                      <span>{language === 'or' ? 'ପାଠ ଶୁଣନ୍ତୁ' : language === 'hi' ? 'सुनें' : 'Listen'}</span>
                                    </>
                                  )}
                                </button>

                                <button
                                  type="button"
                                  onClick={async () => {
                                    try {
                                      await navigator.clipboard?.writeText(fullTextToRecite);
                                      showCalendarToast(
                                        language === 'or'
                                          ? 'ସ୍ତୋତ୍ର କପି ହୋଇଛି'
                                          : language === 'hi'
                                          ? 'स्तोत्र कॉपी हो गया'
                                          : 'Stotra copied',
                                        3000
                                      );
                                    } catch {
                                      showCalendarToast(
                                        language === 'or'
                                          ? 'କପି କରିବାରେ ତ୍ରୁଟି'
                                          : language === 'hi'
                                          ? 'कॉपी विफल रहा'
                                          : 'Failed to copy',
                                        2500
                                      );
                                    }
                                  }}
                                  className="py-2 px-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-bold text-xs transition-all flex items-center justify-center gap-1 cursor-pointer active:scale-95"
                                >
                                  <Copy className="w-3.5 h-3.5 text-amber-300" />
                                  <span>{language === 'or' ? 'କପି କରନ୍ତୁ' : language === 'hi' ? 'कॉपी' : 'Copy'}</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    const stotraTitle =
                                      language === 'or' ? activeStotra.nameOr : language === 'hi' ? activeStotra.nameHi : activeStotra.nameEn;
                                    const brandLabel =
                                      language === 'or'
                                        ? 'ଦିବ୍ୟଜ୍ୟୋତି ବୈଦିକ ପଞ୍ଚାଙ୍ଗ'
                                        : language === 'hi'
                                        ? 'दिव्यज्योति वैदिक पंचांग'
                                        : 'DivyaJyoti Vedic Panchang';
                                    const shareText = `🕉️ ${stotraTitle} 🕉️\n\n${fullTextToRecite}\n\n📍 ${brandLabel} ${formatNumber(currentYear)}`;
                                    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`, '_blank', 'noopener,noreferrer');
                                  }}
                                  className="py-2 px-2 rounded-xl bg-emerald-600/30 hover:bg-emerald-600/40 border border-emerald-500/50 text-emerald-300 font-bold text-xs transition-all flex items-center justify-center gap-1 cursor-pointer active:scale-95"
                                >
                                  <MessageCircle className="w-3.5 h-3.5" />
                                  <span>WhatsApp</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Bottom Card Footer */}
            <div className="pt-2.5 border-t border-slate-800/90 flex items-center justify-between text-[11px] text-slate-400">
              <span className="text-amber-300/90 font-medium flex items-center gap-1">
                <span>📜</span>
                <span>{selectedPanjika[language === 'or' ? 'nameOr' : language === 'hi' ? 'nameHi' : 'nameEn']}</span>
              </span>
              <span>
                {selectedCity[language === 'or' ? 'nameOr' : language === 'hi' ? 'nameHi' : 'nameEn']} •{' '}
                {language === 'or' ? 'ଲାହିଡ଼ୀ' : language === 'hi' ? 'लाहिड़ी' : 'Lahiri'}{' '}
                {formatNumber(selectedDayInfo.panjika.ayanamsa.toFixed(2))}°
              </span>
            </div>
          </div>
          )}

          {/* Smart Vedic Value Tools (Desktop full-width row; Mobile Chapter 4 'studio' inside sticky hub container!) */}
          {(!isMobileViewport || mobileHubSection === 'studio' || mobileAllMode) && (
            <div className="lg:col-span-12" data-no-month-swipe="true">
              <VedicTithiToolsSuite
                selectedDayInfo={activeDaySelectedInfo}
                cityLabel={selectedCity[language === 'or' ? 'nameOr' : language === 'hi' ? 'nameHi' : 'nameEn']}
                stateLabel={selectedStateLabel[language]}
                stateEn={selectedStateEn}
                editionId={selectedPanjika.id}
                lat={selectedCity.lat}
                lon={selectedCity.lon}
                currentYear={currentYear}
                controlledTool={controlledTithiTool}
                toolSignal={tithiToolSignal}
                onJumpToDate={(yr, m0, d) => {
                  setCurrentYear(yr);
                  setCurrentMonth(m0);
                  setSelectedDay(d);
                  setViewMode('month');
                  setMobileHubSection('day');
                  showCalendarToast(
                    language === 'or'
                      ? `${formatNumber(d)} ${GREGORIAN_MONTH_NAMES.or[m0]} ${formatNumber(yr)} ଖୋଲାଗଲା`
                      : language === 'hi'
                      ? `${formatNumber(d)} ${GREGORIAN_MONTH_NAMES.hi[m0]} ${formatNumber(yr)} पर पहुँचे`
                      : `Jumped to ${d} ${GREGORIAN_MONTH_NAMES.en[m0]} ${yr}`,
                    2500
                  );
                  if (typeof document !== 'undefined') {
                    setTimeout(() => {
                      const targetEl = isMobileViewport
                        ? document.getElementById('mobile-quick-day-summary')
                        : document.getElementById('day-inspector-panel');
                      targetEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }, 90);
                  }
                }}
              />
            </div>
          )}

          {/* Mobile Chapter Prev / Next Navigation Footer (inside sticky hub container so tabs stay pinned to the bottom!) */}
          {isMobileViewport && !mobileAllMode && (
            <div className="lg:hidden">
              <CalendarMobileStepFooter
                activeSection={mobileHubSection}
                onSelectSection={handleMobileSectionSelect}
                language={language}
                formatNumber={formatNumber}
              />
            </div>
          )}
        </div>
        );
      })()}

      {/* VIEW MODE 2: WEEKLY TIMELINE */}
      {viewMode === 'week' && (() => {
        const selectedDayIndex = Math.max(0, monthDays.findIndex(d => d.dayOfMonth === selectedDay));
        const weekStartIndex = Math.floor(selectedDayIndex / 7) * 7;
        const weekDays = monthDays.slice(weekStartIndex, Math.min(monthDays.length, weekStartIndex + 7));

        return (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 rounded-2xl bg-cosmic-950/80 border border-slate-800 shadow-xl">
              <div>
                <h3 className="text-sm font-bold text-cosmic-gold flex items-center gap-2">
                  <Clock className="w-4 h-4 text-amber-400" />
                  <span>
                    {language === 'or' ? 'ସାପ୍ତାହିକ ପଞ୍ଚାଙ୍ଗ ସାରଣୀ' : language === 'hi' ? 'साप्ताहिक पंचांग' : 'Weekly Panchanga Schedule'}
                  </span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {weekDays.length > 0 && (
                    <span>
                      {formatNumber(weekDays[0].dayOfMonth)} – {formatNumber(weekDays[weekDays.length - 1].dayOfMonth)} {GREGORIAN_MONTH_NAMES[language][currentMonth]} {formatNumber(currentYear)}
                    </span>
                  )}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={weekStartIndex === 0}
                  onClick={() => {
                    const prevIdx = Math.max(0, weekStartIndex - 7);
                    if (monthDays[prevIdx]) setSelectedDay(monthDays[prevIdx].dayOfMonth);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center gap-1 ${
                    weekStartIndex === 0
                      ? 'opacity-40 cursor-not-allowed border-slate-800 text-slate-500'
                      : 'bg-cosmic-900 border-slate-700 text-slate-200 hover:border-amber-400'
                  }`}
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>{language === 'or' ? 'ପୂର୍ବ ସପ୍ତାହ' : language === 'hi' ? 'पिछला सप्ताह' : 'Prev Week'}</span>
                </button>

                <button
                  type="button"
                  disabled={weekStartIndex + 7 >= monthDays.length}
                  onClick={() => {
                    const nextIdx = Math.min(monthDays.length - 1, weekStartIndex + 7);
                    if (monthDays[nextIdx]) setSelectedDay(monthDays[nextIdx].dayOfMonth);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center gap-1 ${
                    weekStartIndex + 7 >= monthDays.length
                      ? 'opacity-40 cursor-not-allowed border-slate-800 text-slate-500'
                      : 'bg-cosmic-900 border-slate-700 text-slate-200 hover:border-amber-400'
                  }`}
                >
                  <span>{language === 'or' ? 'ପର ସପ୍ତାହ' : language === 'hi' ? 'अगला सप्ताह' : 'Next Week'}</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {weekDays.map((dInfo) => {
                const isWeekToday =
                  dInfo.gregorianYear === liveIstParts.year &&
                  dInfo.gregorianMonth === liveIstParts.month &&
                  dInfo.dayOfMonth === liveIstParts.day;
                const isWeekTodayPostSunrise =
                  isWeekToday && liveIstClockMinutes >= (parseAmPmClockTime(dInfo.panjika.sunrise)?.total ?? 360);
                const weekPanjika = isWeekTodayPostSunrise ? liveNowPanjika : dInfo.panjika;
                const weekIsShukla = weekPanjika.tithi.paksha === 'Shukla';
                const hasWeekTransitioned =
                  isWeekTodayPostSunrise && liveNowPanjika.tithi.nameKey !== dInfo.panjika.tithi.nameKey;
                return (
                <div
                  key={dInfo.dayOfMonth}
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setSelectedDay(dInfo.dayOfMonth);
                    setViewMode('daily');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedDay(dInfo.dayOfMonth);
                      setViewMode('daily');
                    }
                  }}
                  className={`p-4 rounded-3xl border transition-all duration-200 cursor-pointer hover:-translate-y-0.5 ${
                    selectedDay === dInfo.dayOfMonth
                      ? 'bg-gradient-to-b from-cosmic-900 to-cosmic-950 border-cosmic-gold shadow-[0_12px_28px_rgba(245,158,11,0.22),inset_0_1px_0_rgba(255,255,255,0.12)] scale-[1.01]'
                      : 'bg-cosmic-950/75 border-slate-800 hover:border-amber-500/40 shadow-[0_8px_18px_rgba(0,0,0,0.45)]'
                  }`}
                >
                  <div className="flex items-center justify-between border-b border-slate-800/80 pb-2 mb-2.5 gap-2">
                    <div>
                      <span className="text-xs font-bold text-cosmic-gold">
                        {formatNumber(dInfo.dayOfMonth)} {GREGORIAN_MONTH_NAMES[language][currentMonth]}
                      </span>
                      <div className="text-[11px] text-slate-300 font-serif">
                        {isOdishaState ? (
                          <>
                            {formatNumber(dInfo.odiaSolarDay)}{' '}
                            {dInfo.odiaSolarMonth[language === 'or' ? 'nameOr' : language === 'hi' ? 'nameHi' : 'nameEn']}
                          </>
                        ) : dInfo.regionalCalendar?.isSolarPrimary ? (
                          dInfo.regionalCalendar.fullDateLine[language]
                        ) : (
                          dInfo.lunarMonthName[language]
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <LunarSphereMini3D
                        moonPhase={weekPanjika.moonPhase}
                        isShukla={weekIsShukla}
                        size={16}
                        isHighlighted={selectedDay === dInfo.dayOfMonth || dInfo.isPurnima}
                      />
                      <span className="text-xs bg-slate-800 px-2 py-0.5 rounded-lg text-slate-200 font-bold">
                        {tVaara(dInfo.panjika.vaara)}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-300">
                    <div className="text-amber-300 font-bold">
                      {tTithiFromKey(weekPanjika.tithi.nameKey)}
                    </div>
                    {hasWeekTransitioned && (
                      <div className="text-[10px] text-indigo-200 font-semibold">
                        🌅 {language === 'or' ? 'ଉଦୟ ତିଥି:' : language === 'hi' ? 'उदय तिथि:' : 'Sunrise Tithi:'} {tTithiFromKey(dInfo.panjika.tithi.nameKey)}
                      </div>
                    )}
                    {dInfo.tithiTiming?.durationStrOr && (
                      <div className="text-[10px] text-amber-400/90 font-medium">
                        {dInfo.tithiTiming[language === 'or' ? 'durationStrOr' : language === 'hi' ? 'durationStrHi' : 'durationStrEn']}
                      </div>
                    )}
                    <div className="text-slate-300 text-[11px]">
                      ⭐ {tNakshatra(dInfo.panjika.nakshatra.nameKey)}
                    </div>
                    <div className="text-[11px] text-cyan-300">
                      ☀️ {dInfo.suryaRashiInfo?.[language === 'or' ? 'rashiOr' : language === 'hi' ? 'rashiHi' : 'rashiEn']} • 🌙{' '}
                      {dInfo.chandraRashiInfo?.[language === 'or' ? 'rashiOr' : language === 'hi' ? 'rashiHi' : 'rashiEn']}
                    </div>
                    <div className="text-emerald-400 text-[11px]">
                      ✨ {language === 'or' ? 'ଅଭିଜିତ୍:' : language === 'hi' ? 'अभिजित:' : 'Abhijit:'}{' '}
                      {formatTimeRange(dInfo.panjika.muhurtas.abhijit.start, dInfo.panjika.muhurtas.abhijit.end)}
                    </div>
                    <div className="text-rose-400 text-[11px]">
                      ⚠️ {language === 'or' ? 'ରାହୁକାଳ:' : language === 'hi' ? 'राहुकाल:' : 'Rahu Kaal:'}{' '}
                      {formatTimeRange(dInfo.panjika.muhurtas.rahuKaal.start, dInfo.panjika.muhurtas.rahuKaal.end)}
                    </div>
                    {dInfo.digashula && (
                      <div className="text-amber-200/90 text-[10px]">
                        🧭 {language === 'or' ? 'ଶୂଳ:' : language === 'hi' ? 'शूल:' : 'Shula:'}{' '}
                        {dInfo.digashula[language === 'or' ? 'directionOr' : language === 'hi' ? 'directionHi' : 'directionEn']} (
                        {dInfo.digashula[language === 'or' ? 'remedyOr' : language === 'hi' ? 'remedyHi' : 'remedyEn']})
                      </div>
                    )}
                  </div>

                  {dInfo.festivals.length > 0 && (
                    <div className="mt-3 pt-2 border-t border-slate-800/80 text-[10px] font-bold text-amber-300 truncate">
                      🚩 {dInfo.festivals[0][language === 'or' ? 'nameOr' : language === 'hi' ? 'nameHi' : 'nameEn']}
                    </div>
                  )}
                </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* VIEW MODE 3: DAILY TRADITIONAL PANJIKA SHEET */}
      {viewMode === 'daily' && (() => {
        const tcDaily = getTarabalaChandrabalaI18n(selectedDayInfo);
        const foodDaily = getTithiFoodRestrictionI18n(selectedDayInfo.tithiNumber);
        const nakRulerLocalized = tGraha(selectedDayInfo.panjika.nakshatra.ruler);

        return (
        <div className="bg-gradient-to-b from-cosmic-900/95 to-cosmic-950 border-2 border-cosmic-gold/40 rounded-2xl sm:rounded-3xl p-3.5 sm:p-8 shadow-[0_24px_60px_rgba(0,0,0,0.75),inset_0_1px_0_rgba(255,255,255,0.08)] space-y-4 sm:space-y-6">
          {/* Day Navigation */}
          <div className="flex items-center justify-between gap-2 mb-2 sm:mb-4">
            <button
              onClick={() => {
                const prevDay = new Date(selectedDayInfo.date);
                prevDay.setDate(prevDay.getDate() - 1);
                if (prevDay.getFullYear() < minCalendarYear) return;
                if (prevDay.getMonth() !== currentMonth || prevDay.getFullYear() !== currentYear) {
                  setCurrentMonth(prevDay.getMonth());
                  setCurrentYear(prevDay.getFullYear());
                }
                setSelectedDay(prevDay.getDate());
              }}
              className="px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-amber-300 text-xs sm:text-sm flex items-center gap-1 min-h-[40px] active:scale-95 touch-manipulation cursor-pointer"
            >
              <ChevronLeft size={16} />{' '}
              <span className="sm:hidden">{language === 'or' ? 'ପୂର୍ବ' : language === 'hi' ? 'पिछला' : 'Prev'}</span>
              <span className="hidden sm:inline">{language === 'or' ? 'ପୂର୍ବ ଦିନ' : language === 'hi' ? 'पिछला दिन' : 'Previous Day'}</span>
            </button>
            <span className="text-amber-200 font-semibold text-xs sm:text-base text-center truncate">
              {formatNumber(selectedDayInfo.dayOfMonth)} {GREGORIAN_MONTH_NAMES[language][selectedDayInfo.gregorianMonth]} {formatNumber(selectedDayInfo.gregorianYear)}
            </span>
            <button
              onClick={() => {
                const nextDay = new Date(selectedDayInfo.date);
                nextDay.setDate(nextDay.getDate() + 1);
                if (nextDay.getFullYear() > maxCalendarYear) return;
                if (nextDay.getMonth() !== currentMonth || nextDay.getFullYear() !== currentYear) {
                  setCurrentMonth(nextDay.getMonth());
                  setCurrentYear(nextDay.getFullYear());
                }
                setSelectedDay(nextDay.getDate());
              }}
              className="px-3 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-amber-300 text-xs sm:text-sm flex items-center gap-1 min-h-[40px] active:scale-95 touch-manipulation cursor-pointer"
            >
              <span className="sm:hidden">{language === 'or' ? 'ପର' : language === 'hi' ? 'अगला' : 'Next'}</span>
              <span className="hidden sm:inline">{language === 'or' ? 'ପର ଦିନ' : language === 'hi' ? 'अगला दिन' : 'Next Day'}</span> <ChevronRight size={16} />
            </button>
          </div>

          {/* Traditional Palm-leaf Style Header */}
          <div className="text-center border-b border-cosmic-gold/30 pb-5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cosmic-gold/15 text-cosmic-gold font-bold text-xs mb-2 border border-cosmic-gold/30">
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {selectedPanjika[language === 'or' ? 'nameOr' : language === 'hi' ? 'nameHi' : 'nameEn']} •{' '}
                {activePanjikaMeta.authority}
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black font-serif text-slate-100 flex items-center justify-center gap-2.5 flex-wrap">
              <span>{tTithiFromKey(activeDayPanjika.tithi.nameKey)}</span>
              <LunarSphereMini3D
                moonPhase={activeDayPanjika.moonPhase}
                isShukla={activeDayIsShukla}
                size={26}
                isHighlighted={selectedDayInfo.isPurnima || selectedDayInfo.isEkadashi}
              />
            </h2>
            {hasLiveTithiTransitioned && (
              <div className="mt-2 flex items-center justify-center gap-1.5 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-500/15 border border-indigo-400/35 text-[11px] font-bold text-indigo-200">
                  <span>🌅</span>
                  <span>
                    {language === 'or'
                      ? `ଉଦୟ ତିଥି (ସୂର୍ଯ୍ୟୋଦୟ): ${tTithiFromKey(selectedDayInfo.panjika.tithi.nameKey)}`
                      : language === 'hi'
                      ? `उदय तिथि (सूर्योदय): ${tTithiFromKey(selectedDayInfo.panjika.tithi.nameKey)}`
                      : `Sunrise Udaya Tithi: ${tTithiFromKey(selectedDayInfo.panjika.tithi.nameKey)}`}
                  </span>
                </span>
              </div>
            )}
            <div className="text-sm text-cosmic-gold font-bold mt-1">
              {formatNumber(selectedDayInfo.dayOfMonth)} {GREGORIAN_MONTH_NAMES[language][currentMonth]} {formatNumber(currentYear)} •{' '}
              {isOdishaState ? (
                <>
                  {formatNumber(selectedDayInfo.odiaSolarDay)}{' '}
                  {selectedDayInfo.odiaSolarMonth[language === 'or' ? 'nameOr' : language === 'hi' ? 'nameHi' : 'nameEn']}
                </>
              ) : selectedDayInfo.regionalCalendar?.isSolarPrimary ? (
                `${selectedDayInfo.regionalCalendar.fullDateLine[language]} • ${selectedDayInfo.lunarMonthName[language]}`
              ) : (
                `${selectedDayInfo.lunarMonthName[language]} • ${selectedDayInfo.regionalCalendar?.primaryEra[language]}`
              )}{' '}
              • {tVaara(selectedDayInfo.panjika.vaara)}
            </div>
          </div>

          {/* Full Traditional Panchanga Columns */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Tithi */}
            <div className="p-4 rounded-2xl bg-cosmic-950/75 border border-slate-800 shadow-[0_8px_18px_rgba(0,0,0,0.4)]">
              <span className="text-xs text-slate-400 uppercase font-bold block mb-1">
                {language === 'or' ? 'ତିଥି' : language === 'hi' ? 'तिथि' : 'Tithi'}
              </span>
              <span className="text-base font-bold text-slate-100 block">{tTithiFromKey(activeDayPanjika.tithi.nameKey)}</span>
              {hasLiveTithiTransitioned && (
                <span className="text-[11px] text-indigo-300 font-semibold block mt-0.5">
                  🌅 {language === 'or' ? `ଉଦୟ ତିଥି: ${tTithiFromKey(selectedDayInfo.panjika.tithi.nameKey)}` : language === 'hi' ? `उदय तिथि: ${tTithiFromKey(selectedDayInfo.panjika.tithi.nameKey)}` : `Sunrise Tithi: ${tTithiFromKey(selectedDayInfo.panjika.tithi.nameKey)}`}
                </span>
              )}
              <span className="text-[11px] text-amber-400 font-medium block mt-1">
                {selectedDayInfo.tithiTiming?.[language === 'or' ? 'durationStrOr' : language === 'hi' ? 'durationStrHi' : 'durationStrEn'] ||
                  (language === 'or' ? 'ଭୋଗ: ରାତ୍ରି ଶେଷ ପର୍ଯ୍ୟନ୍ତ' : language === 'hi' ? 'रात्रि पर्यंत' : 'Through Night')}
              </span>
            </div>

            {/* Nakshatra */}
            <div className="p-4 rounded-2xl bg-cosmic-950/75 border border-slate-800 shadow-[0_8px_18px_rgba(0,0,0,0.4)]">
              <span className="text-xs text-slate-400 uppercase font-bold block mb-1">
                {language === 'or' ? 'ନକ୍ଷତ୍ର' : language === 'hi' ? 'नक्षत्र' : 'Nakshatra'}
              </span>
              <span className="text-base font-bold text-slate-100 block">{tNakshatra(activeDayPanjika.nakshatra.nameKey)}</span>
              <span className="text-[11px] text-cyan-400 font-medium block mt-1">
                {selectedDayInfo.nakshatraTiming?.[language === 'or' ? 'durationStrOr' : language === 'hi' ? 'durationStrHi' : 'durationStrEn']}
              </span>
              <span className="text-[10px] text-slate-400 mt-1 block">
                {t('pada_label')} {formatNumber(isSelectedToday ? activeDayPanjika.nakshatra.pada : (selectedDayInfo.nakshatraTiming?.pada || activeDayPanjika.nakshatra.pada))} •{' '}
                {language === 'or' ? 'ଅଧିପତି:' : language === 'hi' ? 'अधिपति:' : 'Lord:'} {nakRulerLocalized}
              </span>
            </div>

            {/* Yoga & Karana */}
            <div className="p-4 rounded-2xl bg-cosmic-950/75 border border-slate-800 shadow-[0_8px_18px_rgba(0,0,0,0.4)]">
              <span className="text-xs text-slate-400 uppercase font-bold block mb-1">
                {language === 'or' ? 'ଯୋଗ ଓ କରଣ' : language === 'hi' ? 'योग व करण' : 'Yoga & Karana'}
              </span>
              <span className="text-base font-bold text-slate-100 block">{tYoga(activeDayPanjika.yoga.nameKey)}</span>
              <span className="text-[11px] text-slate-300 block mt-1">
                {language === 'or' ? 'କରଣ:' : language === 'hi' ? 'करण:' : 'Karana:'} {tKarana(activeDayPanjika.karana.nameKey)}
              </span>
              <span className="text-[10px] text-slate-400 mt-0.5 block">
                {language === 'or' ? 'ପକ୍ଷ:' : language === 'hi' ? 'पक्ष:' : 'Paksha:'}{' '}
                {activeDayIsShukla
                  ? (language === 'or' ? 'ଶୁକ୍ଳପକ୍ଷ' : language === 'hi' ? 'शुक्ल पक्ष' : 'Shukla Paksha')
                  : (language === 'or' ? 'କୃଷ୍ଣପକ୍ଷ' : language === 'hi' ? 'कृष्ण पक्ष' : 'Krishna Paksha')}
              </span>
            </div>

            {/* Surya & Chandra Rashi */}
            <div className="p-4 rounded-2xl bg-cosmic-950/75 border border-slate-800 shadow-[0_8px_18px_rgba(0,0,0,0.4)]">
              <span className="text-xs text-slate-400 uppercase font-bold block mb-1">
                {language === 'or' ? 'ସୂର୍ଯ୍ୟ ଓ ଚନ୍ଦ୍ର ରାଶି ସ୍ଫୁଟ' : language === 'hi' ? 'सूर्य व चंद्र राशि स्फुट' : 'Sun & Moon Rashi'}
              </span>
              <div className="text-xs font-bold text-amber-300">
                ☀️ {language === 'or' ? 'ରବି:' : language === 'hi' ? 'सूर्य:' : 'Sun:'}{' '}
                {selectedDayInfo.suryaRashiInfo?.[language === 'or' ? 'rashiOr' : language === 'hi' ? 'rashiHi' : 'rashiEn'] || ''} (
                {language === 'or'
                  ? selectedDayInfo.suryaRashiInfo?.degreesStrOr || ''
                  : formatNumber(selectedDayInfo.suryaRashiInfo?.degreesStrEn || '')}
                )
              </div>
              <div className="text-xs font-bold text-cyan-300 mt-1">
                🌙 {language === 'or' ? 'ଚନ୍ଦ୍ର:' : language === 'hi' ? 'चंद्र:' : 'Moon:'}{' '}
                {selectedDayInfo.chandraRashiInfo?.[language === 'or' ? 'rashiOr' : language === 'hi' ? 'rashiHi' : 'rashiEn'] || ''} (
                {language === 'or'
                  ? selectedDayInfo.chandraRashiInfo?.degreesStrOr || ''
                  : formatNumber(selectedDayInfo.chandraRashiInfo?.degreesStrEn || '')}
                )
              </div>
              <div className="text-[10px] text-slate-400 mt-1">
                {language === 'or' ? 'ଅୟନାଂଶ:' : language === 'hi' ? 'अयनांश:' : 'Ayanamsa:'}{' '}
                {formatNumber(selectedDayInfo.panjika.ayanamsa.toFixed(2))}°
              </div>
            </div>
          </div>

          {/* Astronomical Horizons & Solar Day Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-2xl bg-cosmic-950/65 border border-slate-800/80 text-xs shadow-inner">
            <div className="flex items-center gap-2">
              <Sun className="w-4 h-4 text-amber-400" />
              <div>
                <span className="text-slate-400 block text-[10px]">{t('sunrise')}</span>
                <span className="font-bold font-mono text-slate-100">{formatTime(selectedDayInfo.panjika.sunrise)}</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Sun className="w-4 h-4 text-orange-400" />
              <div>
                <span className="text-slate-400 block text-[10px]">{t('sunset')}</span>
                <span className="font-bold font-mono text-slate-100">{formatTime(selectedDayInfo.panjika.sunset)}</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Moon className="w-4 h-4 text-cyan-400" />
              <div>
                <span className="text-slate-400 block text-[10px]">
                  {isOdishaState
                    ? language === 'or'
                      ? 'ସୌର ଦିବସ'
                      : language === 'hi'
                      ? 'सौर दिवस'
                      : 'Solar Day'
                    : language === 'or'
                    ? 'ଚାନ୍ଦ୍ର ମାସ'
                    : language === 'hi'
                    ? 'चंद्र मास'
                    : 'Lunar Month'}
                </span>
                <span className="font-bold text-amber-300">
                  {isOdishaState ? (
                    <>
                      {formatNumber(selectedDayInfo.odiaSolarDay)}{' '}
                      {selectedDayInfo.odiaSolarMonth[language === 'or' ? 'nameOr' : language === 'hi' ? 'nameHi' : 'nameEn']}
                    </>
                  ) : (
                    selectedDayInfo.lunarMonthName[language]
                  )}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-emerald-400" />
              <div>
                <span className="text-slate-400 block text-[10px]">
                  {language === 'or' ? 'ନିରକ୍ଷ ସ୍ଥାନ' : language === 'hi' ? 'स्थान' : 'Location'}
                </span>
                <span className="font-bold text-slate-200">
                  {selectedCity[language === 'or' ? 'nameOr' : language === 'hi' ? 'nameHi' : 'nameEn']}
                </span>
              </div>
            </div>
          </div>

          {/* Timings: Shubh vs Ashubh */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Auspicious Timings */}
            <div className="p-5 rounded-2xl bg-emerald-950/25 border border-emerald-500/35 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-emerald-300">
                <Sparkles className="w-4 h-4 text-emerald-400" />
                <span>
                  {language === 'or' ? 'ଶୁଭ ବେଳା ଓ ଅମୃତ ମୁହୂର୍ତ୍ତ' : language === 'hi' ? 'शुभ वेला एवं अमृत मुहूर्त' : 'Auspicious Belas & Muhurtas'}
                </span>
              </div>
              <div className="space-y-1.5 text-xs text-slate-200">
                <div className="flex justify-between">
                  <span className="text-slate-400">
                    {language === 'or' ? 'ଅଭିଜିତ୍ ମୁହୂର୍ତ୍ତ:' : language === 'hi' ? 'अभिजित मुहूर्त:' : 'Abhijit Muhurta:'}
                  </span>
                  <span className="font-bold font-mono text-emerald-300">
                    {selectedDayInfo.advanceMuhurtas?.abhijit[language] ||
                      formatTimeRange(selectedDayInfo.panjika.muhurtas.abhijit.start, selectedDayInfo.panjika.muhurtas.abhijit.end)}
                  </span>
                </div>
                {isOdishaState && (
                  <>
                    <div className="flex justify-between">
                      <span className="text-slate-400">
                        {language === 'or' ? 'ଅମୃତ ବେଳା:' : language === 'hi' ? 'अमृत वेला:' : 'Amrita Bela:'}
                      </span>
                      <span className="font-bold font-mono text-emerald-300">
                        {selectedDayInfo.advanceMuhurtas?.amritaBela[language] ||
                          (language === 'or'
                            ? selectedDayInfo.belas.amritaOr || selectedDayInfo.belas.amrita
                            : language === 'hi'
                            ? selectedDayInfo.belas.amritaHi || ''
                            : selectedDayInfo.belas.amritaEn || '')}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">
                        {language === 'or' ? 'ମାହେନ୍ଦ୍ର ବେଳା:' : language === 'hi' ? 'माहेन्द्र वेला:' : 'Mahendra Bela:'}
                      </span>
                      <span className="font-bold font-mono text-emerald-300">
                        {selectedDayInfo.advanceMuhurtas?.mahendraBela[language] ||
                          (language === 'or'
                            ? selectedDayInfo.belas.mahendraOr || selectedDayInfo.belas.mahendra
                            : language === 'hi'
                            ? selectedDayInfo.belas.mahendraHi || ''
                            : selectedDayInfo.belas.mahendraEn || '')}
                      </span>
                    </div>
                  </>
                )}
                {selectedDayInfo.regionalCalendar?.tamilTimings && (
                  <>
                    <div className="flex justify-between pt-1.5 border-t border-emerald-500/25">
                      <span className="text-amber-300 font-semibold">
                        {language === 'or' ? 'ନଲ୍ଲ ନେରମ୍:' : language === 'hi' ? 'नल्ल नेरम्:' : 'Nalla Neram:'}
                      </span>
                      <span className="font-bold font-mono text-emerald-200 text-right">
                        {selectedDayInfo.regionalCalendar.tamilTimings.nallaNeramMorning[language]} /{' '}
                        {selectedDayInfo.regionalCalendar.tamilTimings.nallaNeramEvening[language]}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-amber-300 font-semibold">
                        {language === 'or' ? 'ଗୌରୀ ନଲ୍ଲ ନେରମ୍:' : language === 'hi' ? 'गौरी नल्ल नेरम्:' : 'Gowri Nalla Neram:'}
                      </span>
                      <span className="font-bold font-mono text-amber-200 text-right">
                        {selectedDayInfo.regionalCalendar.tamilTimings.gowriMorning[language]} /{' '}
                        {selectedDayInfo.regionalCalendar.tamilTimings.gowriEvening[language]}
                      </span>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Inauspicious Timings */}
            <div className="p-5 rounded-2xl bg-rose-950/25 border border-rose-500/35 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-rose-300">
                <Clock className="w-4 h-4 text-rose-400" />
                <span>
                  {language === 'or' ? 'ଅଶୁଭ ସମୟ (ବର୍ଜିତ କାଳ)' : language === 'hi' ? 'अशुभ समय (वर्जित काल)' : 'Inauspicious Timings'}
                </span>
              </div>
              <div className="space-y-1.5 text-xs text-slate-200">
                <div className="flex justify-between">
                  <span className="text-slate-400">
                    {language === 'or' ? 'ରାହୁ କାଳ:' : language === 'hi' ? 'राहु काल:' : 'Rahu Kaal:'}
                  </span>
                  <span className="font-bold font-mono text-rose-300">
                    {selectedDayInfo.advanceMuhurtas?.rahuKaal[language] ||
                      formatTimeRange(selectedDayInfo.panjika.muhurtas.rahuKaal.start, selectedDayInfo.panjika.muhurtas.rahuKaal.end)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">
                    {language === 'or' ? 'ଯମଗଣ୍ଡ:' : language === 'hi' ? 'यमगण्ड:' : 'Yamaganda:'}
                  </span>
                  <span className="font-bold font-mono text-rose-300">
                    {selectedDayInfo.advanceMuhurtas?.yamaganda[language] ||
                      formatTimeRange(selectedDayInfo.panjika.muhurtas.yamaganda.start, selectedDayInfo.panjika.muhurtas.yamaganda.end)}
                  </span>
                </div>
                {isOdishaState && (
                  <div className="flex justify-between">
                    <span className="text-slate-400">
                      {language === 'or' ? 'କାଳ ବେଳା:' : language === 'hi' ? 'काल वेला:' : 'Kala Bela:'}
                    </span>
                    <span className="font-bold font-mono text-rose-300">
                      {selectedDayInfo.advanceMuhurtas?.kalaBela[language] ||
                        (language === 'or'
                          ? selectedDayInfo.belas.kalaBelaOr || selectedDayInfo.belas.kalaBela
                          : language === 'hi'
                          ? selectedDayInfo.belas.kalaBelaHi || ''
                          : selectedDayInfo.belas.kalaBelaEn || '')}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Shastric Travel, Tarabala, Chandrabala & Khadya Nishedha */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Digashula & Remedy */}
            <div className="p-4 rounded-2xl bg-amber-950/25 border border-amber-500/35 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                <Compass className="w-4 h-4 text-amber-400" />
                <span>
                  {language === 'or' ? 'ଦିଗଶୂଳ ଓ ଯାତ୍ରା ପ୍ରତିକାର' : language === 'hi' ? 'दिशाशूल एवं यात्रा उपाय' : 'Digashula & Travel Remedy'}
                </span>
              </div>
              <div className="text-xs text-slate-200">
                <span className="text-rose-400 font-bold">
                  {language === 'or' ? 'ଶୂଳ ଦିଗ: ' : language === 'hi' ? 'शूल दिशा: ' : 'Direction: '}
                </span>
                <span>{selectedDayInfo.digashula?.[language === 'or' ? 'directionOr' : language === 'hi' ? 'directionHi' : 'directionEn']}</span>
              </div>
              <div className="text-xs text-emerald-300 font-medium">
                <span className="text-slate-400 font-bold">
                  {language === 'or' ? 'ଯାତ୍ରା ପ୍ରତିକାର: ' : language === 'hi' ? 'उपाय: ' : 'Remedy: '}
                </span>
                <span>{selectedDayInfo.digashula?.[language === 'or' ? 'remedyOr' : language === 'hi' ? 'remedyHi' : 'remedyEn']}</span>
              </div>
            </div>

            {/* Tarabala & Chandrabala */}
            <div className="p-4 rounded-2xl bg-indigo-950/25 border border-indigo-500/35 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-indigo-300">
                <Sparkles className="w-4 h-4 text-indigo-400" />
                <span>
                  {language === 'or' ? 'ତାରାବଳ ଓ ଚନ୍ଦ୍ରବଳ ବିଚାର' : language === 'hi' ? 'ताराबल व चंद्रबल विचार' : 'Tarabala & Chandrabala'}
                </span>
              </div>
              <div className="text-xs text-slate-300">
                <span className="text-amber-400 font-bold">
                  {language === 'or' ? 'ତାରାବଳ: ' : language === 'hi' ? 'ताराबल: ' : 'Tarabala: '}
                </span>
                <span>{tcDaily.tarabala[language]}</span>
              </div>
              <div className="text-xs text-slate-300">
                <span className="text-cyan-400 font-bold">
                  {language === 'or' ? 'ଚନ୍ଦ୍ରବଳ: ' : language === 'hi' ? 'चंद्रबल: ' : 'Chandrabala: '}
                </span>
                <span>{tcDaily.chandrabala[language]}</span>
              </div>
            </div>

            {/* Food Injunction (Khadya Nishedha) */}
            <div className="p-4 rounded-2xl bg-rose-950/25 border border-rose-500/35 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-rose-300">
                <AlertCircle className="w-4 h-4 text-rose-400" />
                <span>{t('food_restriction_label')}</span>
              </div>
              <div className="text-xs text-slate-200 font-medium leading-relaxed">
                {foodDaily[language]}
              </div>
            </div>
          </div>

          {/* Panjika Comparative Tradition Notes */}
          {selectedDayInfo.panjikaNotes && (
            <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-950/40 via-cosmic-950 to-amber-950/40 border border-amber-500/30 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                <BookOpen className="w-4 h-4 text-amber-400" />
                <span>
                  {language === 'or' ? 'ପାଞ୍ଜି ପରମ୍ପରା ଓ ଗଣନା ବିଶେଷତା' : language === 'hi' ? 'पंचांग परंपरा व गणना विशेषता' : 'Panjika Tradition Notes'} (
                  {selectedPanjika[language === 'or' ? 'nameOr' : language === 'hi' ? 'nameHi' : 'nameEn']})
                </span>
              </div>
              <div className="text-xs text-slate-300 leading-relaxed">
                {selectedDayInfo.panjikaNotes[language]}
              </div>
            </div>
          )}
        </div>
        );
      })()}

      {/* VIEW MODE 4: YEARLY FESTIVAL EXPLORER */}
      {viewMode === 'festivals' && (
        <div className="space-y-5">
          {/* Search & Category Filter Header (Zero backdrop-blur -> 144Hz smooth scroll) */}
          <div className="bg-[#090f22] border border-cosmic-gold/30 rounded-3xl p-5 shadow-2xl space-y-4">
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              {/* Search Bar */}
              <div className="relative w-full md:w-96">
                <Search className="w-4 h-4 text-cosmic-gold absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={festivalSearchQuery}
                  onChange={(e) => setFestivalSearchQuery(e.target.value)}
                  placeholder={
                    isOdishaState
                      ? t('search_festival_placeholder')
                      : language === 'or'
                      ? 'ପର୍ବ ଖୋଜନ୍ତୁ (ଦୀପାବଳି, ଏକାଦଶୀ, ସଂକ୍ରାନ୍ତି, ହୋଲି...)'
                      : language === 'hi'
                      ? 'पर्व खोजें (दीपावली, एकादशी, संक्रांति, होली...)'
                      : 'Search festivals (Diwali, Ekadashi, Sankranti, Holi...)'
                  }
                  className="w-full bg-cosmic-950/80 border border-slate-700 rounded-2xl pl-10 pr-4 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cosmic-gold/80"
                />
              </div>

              {/* Total Count */}
              <span className="text-xs font-bold text-cosmic-gold text-center md:text-right">
                {formatNumber(filteredYearFestivals.length)}{' '}
                {isOdishaState
                  ? t('all_festivals_title')
                  : language === 'or'
                  ? `${selectedStateLabel.or} ଓ ଭାରତର ପ୍ରମୁଖ ପର୍ବପର୍ବାଣି`
                  : language === 'hi'
                  ? `${selectedStateLabel.hi} एवं भारत के पावन पर्व-त्योहार`
                  : `Sacred Festivals & Holidays — ${selectedStateLabel.en}`}{' '}
                ({formatNumber(currentYear)})
              </span>
            </div>

            {/* Category Filter Pills */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-1">
              {[
                { id: 'all', label: t('filter_all') },
                { id: 'major', label: language === 'or' ? 'ପ୍ରମୁଖ ପର୍ବ' : language === 'hi' ? 'प्रमुख पर्व' : 'Major Festivals' },
                { id: 'ekadashi', label: t('filter_ekadashi') },
                { id: 'sankranti', label: t('filter_sankranti') },
                ...(isOdishaState ? [{ id: 'jagannath', label: t('filter_jagannath') }] : []),
                { id: 'holiday', label: t('filter_holidays') }
              ].map(f => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFestivalFilterType(f.id as typeof festivalFilterType)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition-all border ${
                    festivalFilterType === f.id
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/60 shadow'
                      : 'bg-cosmic-950/60 text-slate-400 border-slate-800 hover:text-slate-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Festival Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredYearFestivals.map((item, idx) => {
              const fest = item.festival;
              const festDate = item.date;
              return (
                <div
                  key={idx}
                  className="p-4 rounded-2xl bg-cosmic-950/70 border border-slate-800/80 hover:border-cosmic-gold/50 transition-all flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-xs font-black text-cosmic-gold">
                        {fest[language === 'or' ? 'nameOr' : language === 'hi' ? 'nameHi' : 'nameEn']}
                      </span>
                      <span className="text-[10px] bg-cosmic-gold/20 text-cosmic-gold font-bold px-2 py-0.5 rounded-full border border-cosmic-gold/30 whitespace-nowrap">
                        {formatNumber(festDate.getDate())} {SHORT_MONTH_NAMES[language][festDate.getMonth()]}
                      </span>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed mb-3">
                      {language === 'or'
                        ? fest.descriptionOr
                        : language === 'hi'
                        ? fest.descriptionHi || fest.descriptionEn
                        : fest.descriptionEn}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-[10px]">
                    <span className="text-slate-400 font-semibold">
                      {isOdishaState ? (
                        <>
                          {language === 'or'
                            ? 'ଓଡ଼ିଆ:'
                            : language === 'hi'
                            ? 'ओड़िया सौर:'
                            : 'Odia Solar:'}{' '}
                          {formatNumber(item.odiaInfo.odiaSolarDay)}{' '}
                          {item.odiaInfo.odiaSolarMonth[language === 'or' ? 'nameOr' : language === 'hi' ? 'nameHi' : 'nameEn']}
                        </>
                      ) : (
                        <>
                          {language === 'or'
                            ? 'ଚାନ୍ଦ୍ର:'
                            : language === 'hi'
                            ? 'चंद्र:'
                            : 'Lunar:'}{' '}
                          {getConciseLunarMonth(item.odiaInfo, language)} •{' '}
                          {tTithiFromKey(item.odiaInfo.panjika.tithi.nameKey)}
                        </>
                      )}
                    </span>

                    <button
                      type="button"
                      onClick={() =>
                        downloadIcsEvent(
                          language === 'or' ? fest.nameOr : language === 'hi' ? fest.nameHi : fest.nameEn,
                          festDate,
                          language === 'or' ? fest.descriptionOr : language === 'hi' ? (fest.descriptionHi || fest.descriptionEn) : fest.descriptionEn
                        )
                      }
                      className="inline-flex items-center gap-1 text-cyan-300 hover:text-cyan-200 cursor-pointer font-bold"
                    >
                      <CalendarPlus className="w-3 h-3" />
                      <span>{t('add_to_calendar')}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}


      {/* VIEW MODE 6: SHUBHA MUHURTA CALCULATOR */}
      {viewMode === 'muhurta' && (
        <div className="space-y-5 animate-in fade-in duration-300">
          {/* Personalised Rashi & Nakshatra Shubha Muhurta Finder (1900–2150) + Certificate */}
          <MuhurtaFinderPanel
            lat={selectedCity.lat}
            lon={selectedCity.lon}
            cityLabel={formatCityWithState(
              selectedCity[language === 'or' ? 'nameOr' : language === 'hi' ? 'nameHi' : 'nameEn'],
              selectedStateLabel[language]
            )}
            defaultYear={currentYear}
            defaultMonth={currentMonth}
          />

          {/* Header Bar with Category Filter Pills */}
          <div className="p-5 rounded-3xl bg-cosmic-950/80 border border-slate-800 shadow-xl space-y-4">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-cosmic-gold flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-amber-400" />
                  <span>
                    {language === 'or'
                      ? `ଶୁଭ ମୁହୂର୍ତ୍ତ ସାରଣୀ • ${isOdishaState ? heroSolarSpanInfo.spanOr : selectedDayInfo.lunarMonthName.or} / ${GREGORIAN_MONTH_NAMES[language][currentMonth]} ${formatNumber(currentYear)}`
                      : language === 'hi'
                      ? `शुभ मुहूर्त सारणी • ${isOdishaState ? heroSolarSpanInfo.spanHi : selectedDayInfo.lunarMonthName.hi} / ${GREGORIAN_MONTH_NAMES[language][currentMonth]} ${formatNumber(currentYear)}`
                      : `Auspicious Muhurtas • ${isOdishaState ? heroSolarSpanInfo.spanEn : selectedDayInfo.lunarMonthName.en} / ${GREGORIAN_MONTH_NAMES[language][currentMonth]} ${formatNumber(currentYear)}`}
                  </span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  {language === 'or'
                    ? 'ବିବାହ, ବ୍ରତଘର, ଗୃହପ୍ରବେଶ, ଯାନବାହନ ଓ ବ୍ୟବସାୟ ଶୁଭାରମ୍ଭ ପାଇଁ ପ୍ରଶସ୍ତ ଲଗ୍ନ ଓ ବେଳା ନିର୍ଣ୍ଣୟ।'
                    : language === 'hi'
                    ? 'विवाह, उपनयन, गृह प्रवेश, वाहन एवं व्यापार शुभारंभ हेतु प्रामाणिक मुहूर्त।'
                    : 'Auspicious celestial timing windows calculated for weddings, housewarming, thread ceremony, and commerce.'}
                </p>
              </div>

              <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-500/30">
                {formatNumber(filteredMuhurtas.length)}{' '}
                {language === 'or'
                  ? 'ଶୁଭ ମୁହୂର୍ତ୍ତ ଉପଲବ୍ଧ'
                  : language === 'hi'
                  ? 'शुभ मुहूर्त उपलब्ध'
                  : 'Muhurtas Available'}
              </span>
            </div>

            {/* Filter Pills */}
            <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-800">
              {[
                { id: 'all', label: language === 'or' ? 'ସମସ୍ତ ଶୁଭ କାର୍ଯ୍ୟ' : language === 'hi' ? 'सभी मुहूर्त' : 'All Muhurtas' },
                { id: 'vivaha', label: language === 'or' ? 'ବିବାହ (ପାଣିଗ୍ରହଣ)' : language === 'hi' ? 'विवाह' : 'Marriage' },
                { id: 'bratopanayana', label: language === 'or' ? 'ବ୍ରତୋପନୟନ (ବ୍ରତଘର)' : language === 'hi' ? 'उपनयन' : 'Sacred Thread' },
                { id: 'gruhapravesha', label: language === 'or' ? 'ଗୃହପ୍ରବେଶ' : language === 'hi' ? 'गृह प्रवेश' : 'Housewarming' },
                { id: 'vahana', label: language === 'or' ? 'ଯାନବାହନ କ୍ରୟ' : language === 'hi' ? 'वाहन क्रय' : 'Vehicle Purchase' },
                { id: 'vyavasaya', label: language === 'or' ? 'ବ୍ୟବସାୟ ଶୁଭାରମ୍ଭ' : language === 'hi' ? 'व्यापार शुभारंभ' : 'Business Launch' },
                { id: 'namakarana', label: language === 'or' ? 'ନାମକରଣ ଓ ଅନ୍ନପ୍ରାଶନ' : language === 'hi' ? 'नामकरण संस्कार' : 'Naming Ceremony' },
                { id: 'bhoomipuja', label: language === 'or' ? 'ଭୂମିପୂଜା ଓ ଗୃହାରମ୍ଭ' : language === 'hi' ? 'भूमि पूजन' : 'Foundation Laying' }
              ].map(pill => (
                <button
                  key={pill.id}
                  onClick={() => setMuhurtaFilterType(pill.id as typeof muhurtaFilterType)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                    muhurtaFilterType === pill.id
                      ? 'bg-amber-500 text-slate-950 border-amber-300 shadow-md font-black'
                      : 'bg-cosmic-900/60 text-slate-300 border-white/10 hover:border-amber-500/40 hover:bg-cosmic-800'
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>
          </div>

          {/* Muhurta Cards Grid */}
          {filteredMuhurtas.length === 0 ? (
            <div className="p-12 text-center rounded-3xl bg-cosmic-950/40 border border-slate-800">
              <Sparkles className="w-10 h-10 text-slate-600 mx-auto mb-3" />
              <p className="text-slate-400 text-sm">
                {language === 'or'
                  ? 'ଏହି ମାସରେ ମନୋନୀତ ବିଭାଗ ପାଇଁ କୌଣସି ଶୁଭ ମୁହୂର୍ତ୍ତ ଉପଲବ୍ଧ ନାହିଁ (ମଳମାସ କିମ୍ବା ଚାତୁର୍ମାସ୍ୟା ନିୟମ କାରଣରୁ)।'
                  : language === 'hi'
                  ? 'चयनित मास में इस श्रेणी हेतु कोई शुभ मुहूर्त उपलब्ध नहीं है (अधिकमास या चातुर्मास्य नियम के कारण)।'
                  : 'No auspicious muhurtas found for this category in the selected month.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredMuhurtas.map(m => (
                <div
                  key={m.id}
                  className="p-4 rounded-2xl bg-gradient-to-br from-cosmic-950 via-[#101c36] to-cosmic-950 border border-amber-500/30 hover:border-amber-500/60 transition-all shadow-lg flex flex-col justify-between"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40">
                        {language === 'or' ? m.typeOr : language === 'hi' ? m.typeHi : m.typeEn}
                      </span>
                      <span className="text-xs text-cosmic-gold font-bold">
                        {formatNumber(m.date.getDate())} {GREGORIAN_MONTH_NAMES[language][m.date.getMonth()]}
                      </span>
                    </div>

                    <div className="text-sm font-bold text-white">
                      {language === 'or' ? m.dayOfWeekOr : language === 'hi' ? m.dayOfWeekHi : m.dayOfWeekEn}
                      {isOdishaState ? (
                        <>
                          {' '}•{' '}
                          {language === 'or'
                            ? m.odiaSolarDate
                            : language === 'hi'
                            ? m.solarDateHi || m.odiaSolarDate
                            : m.solarDateEn || m.odiaSolarDate}
                        </>
                      ) : m.solarDateHi || m.solarDateEn ? (
                        <>
                          {' '}•{' '}
                          {language === 'or'
                            ? m.odiaSolarDate
                            : language === 'hi'
                            ? m.solarDateHi
                            : m.solarDateEn}
                        </>
                      ) : null}
                    </div>

                    <div className="text-xs text-slate-300 space-y-1.5 bg-black/40 p-3 rounded-2xl border border-white/5">
                      <div className="flex justify-between items-center gap-2">
                        <span className="text-slate-400">{language === 'or' ? 'ତିଥି:' : language === 'hi' ? 'तिथि:' : 'Tithi:'}</span>
                        <span className="text-amber-200 font-semibold text-right">
                          {language === 'or' ? m.tithiNameOr : language === 'hi' ? (m.tithiNameHi || m.tithiNameEn) : m.tithiNameEn}
                        </span>
                      </div>
                      <div className="flex justify-between items-center gap-2">
                        <span className="text-slate-400">{language === 'or' ? 'ନକ୍ଷତ୍ର:' : language === 'hi' ? 'नक्षत्र:' : 'Nakshatra:'}</span>
                        <span className="text-amber-200 font-semibold text-right">
                          {language === 'or' ? m.nakshatraNameOr : language === 'hi' ? (m.nakshatraNameHi || m.nakshatraNameEn) : m.nakshatraNameEn}
                        </span>
                      </div>
                      <div className="flex justify-between items-center gap-2">
                        <span className="text-slate-400">{language === 'or' ? 'ଶୁଭ ଲଗ୍ନ:' : language === 'hi' ? 'शुभ लग्न:' : 'Shubha Lagna:'}</span>
                        <span className="text-cyan-300 font-semibold text-right">
                          {language === 'or' ? m.shubhaLagna : language === 'hi' ? (m.shubhaLagnaHi || m.shubhaLagnaEn) : (m.shubhaLagnaEn || m.shubhaLagna)}
                        </span>
                      </div>
                      <div className="flex justify-between items-center gap-2">
                        <span className="text-slate-400">{language === 'or' ? 'ସମୟ ବେଳା:' : language === 'hi' ? 'समय वेला:' : 'Time Window:'}</span>
                        <span className="text-emerald-300 font-bold text-right">
                          {language === 'or' ? m.timeWindow : language === 'hi' ? (m.timeWindowHi || m.timeWindowEn) : (m.timeWindowEn || m.timeWindow)}
                        </span>
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      {language === 'or' ? m.significanceOr : language === 'hi' ? m.significanceHi : m.significanceEn}
                    </p>
                  </div>

                  {/* Actions: 1-Touch Date Jumper & .ics Export */}
                  <div className="grid grid-cols-2 gap-2 pt-2.5 mt-2.5 border-t border-slate-800/80">
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentYear(m.date.getFullYear());
                        setCurrentMonth(m.date.getMonth());
                        setSelectedDay(m.date.getDate());
                        setViewMode('month');
                        setTimeout(() => {
                          document.getElementById('day-inspector-panel')?.scrollIntoView({ behavior: 'smooth' });
                        }, 150);
                      }}
                      className="py-2 px-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-300 font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                    >
                      <CalendarIcon className="w-3.5 h-3.5" />
                      <span>{language === 'or' ? 'ଏହି ଦିନ ଦେଖନ୍ତୁ' : language === 'hi' ? 'इस दिन पर जाएं' : 'Go to Day'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const icsTitle =
                          language === 'or' ? m.typeOr : language === 'hi' ? m.typeHi : `${m.typeEn} Muhurta`;
                        const icsDesc =
                          language === 'or'
                            ? `${m.typeOr} (${m.shubhaLagna})\nସମୟ ବେଳା: ${m.timeWindow}\nତିଥି: ${m.tithiNameOr}\nନକ୍ଷତ୍ର: ${m.nakshatraNameOr}\n${m.significanceOr}`
                            : language === 'hi'
                            ? `${m.typeHi} (${m.shubhaLagnaHi || m.shubhaLagna})\nसमय वेला: ${m.timeWindowHi || m.timeWindow}\nतिथि: ${m.tithiNameHi || m.tithiNameOr}\nनक्षत्र: ${m.nakshatraNameHi || m.nakshatraNameEn}\n${m.significanceHi}`
                            : `${m.typeEn} (${m.shubhaLagnaEn || m.shubhaLagna})\nTime Window: ${m.timeWindowEn || m.timeWindow}\nTithi: ${m.tithiNameEn}\nNakshatra: ${m.nakshatraNameEn}\n${m.significanceEn}`;
                        downloadIcsEvent(icsTitle, m.date, icsDesc);
                        const winObj = typeof window !== 'undefined' ? (window as unknown as { AndroidShareBridge?: unknown; AndroidPrintBridge?: unknown }) : null;
                        const isMobileOrWebView =
                          Boolean(winObj?.AndroidShareBridge || winObj?.AndroidPrintBridge) ||
                          (typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent));
                        if (!isMobileOrWebView) {
                          showCalendarToast(
                            language === 'or'
                              ? 'ମୁହୂର୍ତ୍ତ କ୍ୟାଲେଣ୍ଡର ଇଭେଣ୍ଟ ଡାଉନଲୋଡ଼ ହେଲା'
                              : language === 'hi'
                              ? 'मुहूर्त कैलेंडर इवेंट डाउनलोड हो गया'
                              : 'Calendar event downloaded',
                            3000
                          );
                        }
                      }}
                      className="py-2 px-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/40 text-cyan-300 font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                      title={language === 'or' ? '.ics କ୍ୟାଲେଣ୍ଡର ଇଭେଣ୍ଟ ଡାଉନଲୋଡ଼ କରନ୍ତୁ' : language === 'hi' ? '.ics कैलेंडर इवेंट डाउनलोड करें' : 'Download .ics Calendar Event'}
                    >
                      <CalendarPlus className="w-3.5 h-3.5" />
                      <span>{language === 'or' ? '+ କ୍ୟାଲେଣ୍ଡର' : language === 'hi' ? '+ कैलेंडर' : '+ Calendar'}</span>
                    </button>

                    {m.type === 'vivaha' && (
                      <button
                        type="button"
                        onClick={() => navigateToTab('milan')}
                        className="col-span-2 py-2 px-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-rose-200 font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                      >
                        <span>❤️</span>
                        <span>
                          {language === 'or'
                            ? '୩୬-ଗୁଣ ବିବାହ ଯୋଟକ ମିଳନ ଯାଞ୍ଚ କରନ୍ତୁ →'
                            : language === 'hi'
                            ? '३६-गुण विवाह कुंडली मिलान जाँचें →'
                            : 'Check 36-Guna Marriage Compatibility →'}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* VIEW MODE 7: SRIMANDIR SACRED NITI & 56 BHOGA */}
      {isOdishaState && viewMode === 'srimandir' && (
        <div className="space-y-5 animate-in fade-in duration-300">
          {/* Subtabs Selector */}
          <div className="flex items-center gap-1.5 p-1.5 bg-cosmic-950/80 border border-slate-800 rounded-2xl max-w-xl shadow-xl overflow-x-auto no-scrollbar">
            <button
              onClick={() => setSrimandirTab('niti')}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                srimandirTab === 'niti'
                  ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {language === 'or' ? 'ଦୈନିକ ୧୪ ନୀତି' : language === 'hi' ? 'दैनिक १४ नीति' : '14 Daily Rituals'}
            </button>
            <button
              onClick={() => setSrimandirTab('bhoga')}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                srimandirTab === 'bhoga'
                  ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {language === 'or' ? 'ଛପନ ଭୋଗ (୫୬)' : language === 'hi' ? 'छप्पन भोग (५६)' : '56 Bhogas'}
            </button>
            <button
              onClick={() => setSrimandirTab('besha')}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                srimandirTab === 'besha'
                  ? 'bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {language === 'or' ? '୩୨ ଦିବ୍ୟ ବେଶ' : language === 'hi' ? '३२ दिव्य वेश' : '32 Sacred Beshas'}
            </button>
          </div>

          {/* Subtab 1: Srimandir 14 Daily Nitis */}
          {srimandirTab === 'niti' && (
            <div className="space-y-3">
              <div className="p-4 rounded-2xl bg-cosmic-950/70 border border-slate-800 text-xs text-slate-300 leading-relaxed">
                {language === 'or'
                  ? 'ଶ୍ରୀମନ୍ଦିରରେ ପ୍ରତିଦିନ ପ୍ରଭୁ ଶ୍ରୀଜଗନ୍ନାଥ, ବଳଭଦ୍ର ଓ ସୁଭଦ୍ରାଙ୍କର ପ୍ରାତଃ ୫ଟା ଦ୍ୱାରଫିଟାରୁ ଆରମ୍ଭ କରି ରାତ୍ର ୧୧:୩୦ ପହୁଡ଼ ପର୍ଯ୍ୟନ୍ତ ୧୪ଟି ପ୍ରଧାନ ନୀତି ଶାସ୍ତ୍ରୋକ୍ତ ବିଧିରେ ଅନୁଷ୍ଠିତ ହୁଏ।'
                  : language === 'hi'
                  ? 'श्रीजगन्नाथ मंदिर (पुरी) में प्रतिदिन प्रातः ०५:०० द्वारफिता से लेकर रात्रि ११:३० पहुड़ (शयन) तक १४ प्रमुख शास्त्रीय नीतियाँ अविच्छिन्न परंपरा से संपन्न होती हैं।'
                  : 'Lord Jagannath Temple follows an unbroken lineage of 14 canonical daily rites from 05:00 AM Dwaraphita to 11:30 PM Ratri Pahuda.'}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {SRIMANDIR_DAILY_NITI.map(niti => {
                  const nitiLoc = localizeSrimandirNiti(niti, language);
                  return (
                    <div
                      key={niti.id}
                      className="p-4 rounded-2xl bg-cosmic-950/80 border border-slate-800/90 hover:border-amber-500/40 transition-all flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <div className="flex items-center gap-2">
                            <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-300 flex items-center justify-center text-[10px] font-bold">
                              {formatNumber(niti.order)}
                            </span>
                            <span className="font-bold text-sm text-cosmic-gold">
                              {language === 'or' ? niti.nameOr : language === 'hi' ? niti.nameHi : niti.nameEn}
                            </span>
                          </div>
                          <span className="text-xs font-semibold px-2 py-0.5 rounded-lg bg-white/5 text-cyan-300 border border-white/5">
                            {nitiLoc.timeApprox}
                          </span>
                        </div>

                        <p className="text-xs text-slate-300 leading-relaxed mt-2 mb-2">
                          {language === 'or' ? niti.descriptionOr : language === 'hi' ? niti.descriptionHi : niti.descriptionEn}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-slate-800/80 text-[11px] text-slate-400">
                        <span className="font-semibold text-slate-300">
                          {language === 'or' ? 'ନିୟୋଜିତ ସେବକ:' : language === 'hi' ? 'नियुक्त सेवक:' : 'Servitors:'}
                        </span>{' '}
                        {nitiLoc.sevaka}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Subtab 2: Chhapana Bhoga (56 Bhoga) */}
          {srimandirTab === 'bhoga' && (
            <div className="space-y-4">
              {/* Search and Category Filter Bar */}
              <div className="p-4 rounded-2xl bg-cosmic-950/80 border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={bhogaSearchQuery}
                    onChange={(e) => setBhogaSearchQuery(e.target.value)}
                    placeholder={
                      language === 'or'
                        ? 'ଭୋଗ ନାମ ଖୋଜନ୍ତୁ (ଯଥା: ଖଜା, କାନିକା...)'
                        : language === 'hi'
                        ? '५६ भोग खोजें (जैसे: खाजा, कानिका...)'
                        : 'Search 56 Bhogas (e.g. Khaja, Kanika...)'
                    }
                    className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-cosmic-900 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'all', label: language === 'or' ? 'ସମସ୍ତ (୫୬)' : language === 'hi' ? 'सभी (५६)' : 'All (56)' },
                    { id: 'sukhila', label: language === 'or' ? 'ଶୁଖିଲା ଭୋଗ' : language === 'hi' ? 'सूखा भोग' : 'Dry Sweets' },
                    { id: 'sankhudi', label: language === 'or' ? 'ସଙ୍ଖୁଡ଼ି (ଅନ୍ନ-ଡାଲି-ତରକାରୀ)' : language === 'hi' ? 'पका अन्न भोग' : 'Cooked Feast' },
                    { id: 'dugdhajata', label: language === 'or' ? 'ଦୁଗ୍ଧଜାତ ଭୋଗ' : language === 'hi' ? 'दुग्ध भोग' : 'Milk Sweets' }
                  ].map(cat => (
                    <button
                      key={cat.id}
                      onClick={() => setBhogaCategoryFilter(cat.id as typeof bhogaCategoryFilter)}
                      className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                        bhogaCategoryFilter === cat.id
                          ? 'bg-amber-500 text-slate-950 border-amber-300 font-bold'
                          : 'bg-cosmic-900/60 text-slate-300 border-white/10 hover:border-amber-500/40'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 56 Bhoga Items Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {filteredBhogas.map(bhoga => {
                  const bhogaLoc = localizeChhapanaBhoga(bhoga, language);
                  return (
                    <div
                      key={bhoga.id}
                      className="p-3.5 rounded-2xl bg-cosmic-950/80 border border-slate-800/80 hover:border-amber-500/40 transition-all flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1 mb-1.5">
                          <span className="font-bold text-sm text-cosmic-gold">
                            {language === 'or' ? bhoga.nameOr : language === 'hi' ? bhoga.nameHi : bhoga.nameEn}
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/5 text-amber-300 border border-white/5 whitespace-nowrap">
                            {bhogaLoc.category}
                          </span>
                        </div>

                        <div className="text-[11px] text-slate-300 space-y-1 mb-2">
                          <div>
                            <span className="text-slate-400">
                              {language === 'or' ? 'ଉପାଦାନ:' : language === 'hi' ? 'सामग्री:' : 'Ingredients:'}{' '}
                            </span>
                            <span>{bhogaLoc.ingredients}</span>
                          </div>
                        </div>
                      </div>

                      <p className="text-[10px] text-slate-400 italic pt-2 border-t border-slate-800/60">
                        {bhogaLoc.significance}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Subtab 3: Srimandir 32 Sacred Jagannath Beshas Directory */}
          {srimandirTab === 'besha' && (
            <div className="space-y-4">
              {/* Search Bar & Summary Banner */}
              <div className="p-4 rounded-2xl bg-cosmic-950/80 border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-lg">
                <div className="relative w-full sm:w-80">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={beshaSearchQuery}
                    onChange={(e) => setBeshaSearchQuery(e.target.value)}
                    placeholder={
                      language === 'or'
                        ? 'ବେଶ ନାମ, ଋତୁ କିମ୍ବା ତିଥି ଖୋଜନ୍ତୁ (ଯଥା: ନାଗାର୍ଜୁନ, ସୁନା...)'
                        : language === 'hi'
                        ? '३२ दिव्य वेश खोजें (जैसे: सुना, पद्म, नागार्जुन...)'
                        : 'Search 32 Jagannath Beshas...'
                    }
                    className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-cosmic-900 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <span className="px-2.5 py-1 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 font-bold">
                    {language === 'or'
                      ? `ସମୁଦାୟ ${formatNumber(filteredBeshas.length)}ଟି ବେଶ`
                      : language === 'hi'
                      ? `कुल ${formatNumber(filteredBeshas.length)} दिव्य वेश`
                      : `Total ${filteredBeshas.length} Beshas`}
                  </span>
                </div>
              </div>

              {/* 32 Beshas Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredBeshas.map(besha => {
                  const beshaLoc = localizeSrimandirBesha(besha, language);
                  return (
                    <div
                      key={besha.id}
                      className="p-4 rounded-2xl bg-gradient-to-br from-cosmic-950 via-[#121c32] to-cosmic-950 border border-amber-500/25 hover:border-amber-500/60 transition-all shadow-xl flex flex-col justify-between group"
                    >
                      <div className="space-y-2.5">
                        {/* Card Header: Order badge + Name + Season */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-full bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center text-[10px] font-black shrink-0 shadow-sm">
                              {formatNumber(besha.order)}
                            </span>
                            <div>
                              <h4 className="font-bold text-sm text-cosmic-gold group-hover:text-amber-300 transition-colors">
                                {language === 'or' ? besha.nameOr : language === 'hi' ? besha.nameHi : besha.nameEn}
                              </h4>
                              {language === 'en' && besha.nameOr && (
                                <span className="text-[10px] text-slate-400 block">
                                  {besha.nameOr}
                                </span>
                              )}
                            </div>
                          </div>

                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 shrink-0 font-medium">
                            {beshaLoc.season}
                          </span>
                        </div>

                        {/* Occasion & Darshan Time */}
                        <div className="p-2.5 rounded-xl bg-black/40 border border-white/5 text-xs space-y-1.5">
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="text-slate-400 shrink-0">
                              {language === 'or' ? 'ଅବସର / ତିଥି:' : language === 'hi' ? 'अवसर / तिथि:' : 'Occasion / Tithi:'}
                            </span>
                            <span className="text-amber-200 font-semibold text-right">{beshaLoc.occasion}</span>
                          </div>
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="text-slate-400 shrink-0">
                              {language === 'or' ? 'ଦର୍ଶନ ବେଳା:' : language === 'hi' ? 'दर्शन समय:' : 'Darshan Window:'}
                            </span>
                            <span className="text-cyan-300 font-medium text-right">{beshaLoc.darshanTime}</span>
                          </div>
                        </div>

                        {/* Sacred Attire & Ornaments */}
                        <div className="text-xs text-slate-300 space-y-1">
                          <span className="text-[11px] font-bold text-amber-400 block">
                            {language === 'or' ? 'ଦିବ୍ୟ ବସ୍ତ୍ର ଓ ଅଳଙ୍କାର:' : language === 'hi' ? 'दिव्य वस्त्र एवं आभूषण:' : 'Sacred Attire & Ornaments:'}
                          </span>
                          <p className="text-[11px] text-slate-300 leading-relaxed bg-white/5 p-2 rounded-lg border border-white/5">
                            {beshaLoc.attire}
                          </p>
                        </div>

                        {/* Puranic Significance */}
                        <div className="text-[11px] text-slate-400 leading-relaxed pt-1">
                          <span className="text-slate-500 font-semibold">
                            {language === 'or' ? 'ପୌରାଣିକ ମାହାତ୍ମ୍ୟ:' : language === 'hi' ? 'पौराणिक माहात्म्य:' : 'Significance:'}{' '}
                          </span>
                          <span>{beshaLoc.significance}</span>
                        </div>
                      </div>

                    {/* 1-Click Date Jumper Button */}
                    <div className="pt-3 mt-3 border-t border-slate-800/80">
                      <button
                        type="button"
                        onClick={() => {
                          const exactMatch = findSrimandirBeshaDay(
                            besha,
                            currentYear,
                            selectedCity.lat,
                            selectedCity.lon,
                            selectedPanjika.id
                          );
                          if (exactMatch) {
                            setCurrentMonth(exactMatch.gregorianMonth);
                            setSelectedDay(exactMatch.dayOfMonth);
                            setViewMode('month');
                            const dateTxt = `${formatNumber(exactMatch.dayOfMonth)} ${GREGORIAN_MONTH_NAMES[language][exactMatch.gregorianMonth]} ${formatNumber(currentYear)}`;
                            showCalendarToast(
                              language === 'or'
                                ? `${besha.nameOr} — ${dateTxt}`
                                : language === 'hi'
                                ? `${besha.nameHi} — ${dateTxt}`
                                : `${besha.nameEn} — ${dateTxt}`,
                              3000
                            );
                          } else {
                            const targetMonth = LUNAR_MONTH_TO_GREGORIAN_APPROX[besha.monthId] ?? currentMonth;
                            setCurrentMonth(targetMonth);
                            setSelectedDay(15);
                            setViewMode('month');
                            showCalendarToast(
                              language === 'or'
                                ? `${besha.nameOr} (${GREGORIAN_MONTH_NAMES.or[targetMonth]} ମାସ)`
                                : language === 'hi'
                                ? `${besha.nameHi} (${GREGORIAN_MONTH_NAMES.hi[targetMonth]} माह)`
                                : `Opened ${besha.nameEn} (${GREGORIAN_MONTH_NAMES.en[targetMonth]})`,
                              3000
                            );
                          }
                        }}
                        className="w-full py-1.5 px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-300 font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                      >
                        <CalendarIcon className="w-3.5 h-3.5" />
                        <span>
                          {language === 'or'
                            ? '📅 ଏହି ମାସ କ୍ୟାଲେଣ୍ଡରରେ ଦେଖନ୍ତୁ'
                            : language === 'hi'
                            ? '📅 इस माह को कैलेंडर में देखें'
                            : 'View in Calendar'}
                        </span>
                      </button>
                    </div>
                  </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* VIEW MODE 8: ECLIPSES (REAL ASTRONOMICAL ENGINE 1900–2150+) */}
      {viewMode === 'eclipses' && (
        <div className="space-y-4 animate-in fade-in duration-300" data-testid="eclipses-panel">
          <div className="p-5 rounded-3xl bg-cosmic-950/90 border border-slate-800 shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-cosmic-gold flex items-center gap-2">
                <Moon className="w-5 h-5 text-cyan-400" />
                <span>
                  {language === 'or'
                    ? `ସୂର୍ଯ୍ୟ ପରାଗ ଓ ଚନ୍ଦ୍ର ଗ୍ରହଣ ସାରଣୀ (${formatNumber(PANJIKA_MIN_YEAR)} – ${formatNumber(PANJIKA_MIN_YEAR + PANJIKA_YEAR_COUNT - 1)})`
                    : language === 'hi'
                    ? `सूर्य ग्रहण एवं चंद्र ग्रहण सारणी (${formatNumber(PANJIKA_MIN_YEAR)} – ${formatNumber(PANJIKA_MIN_YEAR + PANJIKA_YEAR_COUNT - 1)})`
                    : `Solar & Lunar Eclipse Timetable (${PANJIKA_MIN_YEAR} – ${PANJIKA_MIN_YEAR + PANJIKA_YEAR_COUNT - 1})`}
                </span>
              </h3>
              <p className="text-xs text-slate-300 mt-0.5">
                {language === 'or'
                  ? `${selectedCity.nameOr} ଅକ୍ଷାଂଶ-ଦ୍ରାଘିମା ଅନୁସାରେ ପ୍ରତ୍ୟକ୍ଷ ଜ୍ୟୋତିର୍ବିଜ୍ଞାନ ଗଣିତ: ସ୍ପର୍ଶ, ମଧ୍ୟ, ମୋକ୍ଷ ଓ ପାକତ୍ୟାଗ ନିୟମ।`
                  : language === 'hi'
                  ? `${selectedCity.nameHi} अक्षांश-देशांतर के अनुसार वास्तविक खगोलीय गणना: स्पर्श, मध्य, मोक्ष और सूतक नियम।`
                  : `Real-time astronomical eclipse calculations for ${selectedCity.nameEn}: Sparsha, Madhya, Moksha, and Sutaka/Pakatyaga rules.`}
              </p>
            </div>

            {/* Perpetual Year Selector (1900–2150+) */}
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-amber-300 text-xs font-semibold">
                {language === 'or' ? 'ବର୍ଷ ଚୟନ:' : language === 'hi' ? 'वर्ष चुनें:' : 'Select Year:'}
              </span>
              <select
                data-testid="eclipse-year-select"
                value={eclipseFilterYear || currentYear}
                onChange={(e) => setEclipseFilterYear(Number(e.target.value))}
                className="bg-cosmic-900 border border-amber-500/35 rounded-xl px-3 py-1.5 text-white text-sm font-bold focus:outline-none focus:border-amber-400 cursor-pointer"
              >
                {perpetualYearOptions.map(y => (
                  <option key={y} value={y} className="bg-slate-950 text-white">
                    {formatNumber(y)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {yearEclipses.length === 0 ? (
            <div className="p-6 rounded-2xl bg-cosmic-950/80 border border-slate-800 text-center text-sm text-slate-300">
              {language === 'or'
                ? `${formatNumber(eclipseFilterYear || currentYear)} ବର୍ଷରେ କୌଣସି ପ୍ରମୁଖ ଗ୍ରହଣ ଚିହ୍ନଟ ହୋଇନାହିଁ।`
                : language === 'hi'
                ? `वर्ष ${formatNumber(eclipseFilterYear || currentYear)} में कोई प्रमुख ग्रहण नहीं मिला।`
                : `No major eclipses detected for ${eclipseFilterYear || currentYear}.`}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {yearEclipses.map(eclipse => {
                const subTypeLabel =
                  language === 'or'
                    ? eclipse.subTypeOr
                    : language === 'hi'
                    ? (eclipse.subTypeHi || eclipse.subTypeEn || eclipse.subTypeOr)
                    : (eclipse.subTypeEn || eclipse.subTypeOr);
                const tithiLabel =
                  language === 'or'
                    ? eclipse.tithiOr
                    : language === 'hi'
                    ? (eclipse.tithiHi || eclipse.tithiEn || eclipse.tithiOr)
                    : (eclipse.tithiEn || eclipse.tithiOr);
                const sparshaVal =
                  language === 'or'
                    ? eclipse.sparshaTime
                    : language === 'hi'
                    ? (eclipse.sparshaTimeHi || eclipse.sparshaTimeEn || eclipse.sparshaTime)
                    : (eclipse.sparshaTimeEn || eclipse.sparshaTime);
                const madhyaVal =
                  language === 'or'
                    ? eclipse.madhyaTime
                    : language === 'hi'
                    ? (eclipse.madhyaTimeHi || eclipse.madhyaTimeEn || eclipse.madhyaTime)
                    : (eclipse.madhyaTimeEn || eclipse.madhyaTime);
                const mokshaVal =
                  language === 'or'
                    ? eclipse.mokshaTime
                    : language === 'hi'
                    ? (eclipse.mokshaTimeHi || eclipse.mokshaTimeEn || eclipse.mokshaTime)
                    : (eclipse.mokshaTimeEn || eclipse.mokshaTime);
                const pakatyagaVal =
                  language === 'or'
                    ? eclipse.pakatyagaTime
                    : language === 'hi'
                    ? (eclipse.pakatyagaTimeHi || eclipse.pakatyagaTimeEn || eclipse.pakatyagaTime)
                    : (eclipse.pakatyagaTimeEn || eclipse.pakatyagaTime);

                return (
                  <div
                    key={eclipse.id}
                    className={`p-4 rounded-2xl border transition-all shadow-lg flex flex-col justify-between ${
                      eclipse.visibleInOdisha
                        ? 'bg-gradient-to-br from-cosmic-950 via-[#13223f] to-cosmic-950 border-amber-500/40'
                        : 'bg-cosmic-950/75 border-slate-800/80 opacity-90'
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${
                            eclipse.type === 'solar'
                              ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                              : 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                          }`}>
                            {language === 'or' ? eclipse.typeOr : language === 'hi' ? eclipse.typeHi : eclipse.typeEn}
                          </span>
                          <span className="text-xs text-slate-300 font-semibold">
                            {subTypeLabel}
                          </span>
                        </div>

                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                          eclipse.visibleInOdisha
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            : 'bg-slate-800 text-slate-400'
                        }`}>
                          {eclipse.visibleInOdisha
                            ? language === 'or'
                              ? isOdishaState
                                ? 'ଓଡ଼ିଶାରେ ଦୃଶ୍ୟ'
                                : 'ଏଠାରେ ଦୃଶ୍ୟ'
                              : language === 'hi'
                              ? 'यहाँ दृश्यमान'
                              : 'Visible Here'
                            : language === 'or'
                            ? 'ଅଦୃଶ୍ୟ'
                            : language === 'hi'
                            ? 'अदृश्य'
                            : 'Not Visible Here'}
                        </span>
                      </div>

                      <div className="text-sm font-bold text-white">
                        {(() => {
                          const [ey, em, ed] = eclipse.dateStr.split('-').map(Number);
                          if (ey && em && ed && em >= 1 && em <= 12) {
                            return `${formatNumber(ed)} ${GREGORIAN_MONTH_NAMES[language][em - 1]} ${formatNumber(ey)}`;
                          }
                          return formatNumber(eclipse.dateStr);
                        })()}{' '}
                        • {tithiLabel}
                      </div>

                      <div className="text-xs text-slate-300 space-y-1.5 bg-black/40 p-3 rounded-xl border border-white/5">
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-400">
                            {language === 'or' ? 'ସ୍ପର୍ଶ କାଳ:' : language === 'hi' ? 'स्पर्श काल:' : 'Sparsha (Start):'}
                          </span>
                          <span className="text-amber-300 font-semibold">{sparshaVal}</span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-400">
                            {language === 'or' ? 'ଗ୍ରହଣ ମଧ୍ୟ:' : language === 'hi' ? 'ग्रहण मध्य:' : 'Madhya (Peak):'}
                          </span>
                          <span className="text-amber-300 font-semibold">{madhyaVal}</span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-400">
                            {language === 'or' ? 'ମୋକ୍ଷ କାଳ:' : language === 'hi' ? 'मोक्ष काल:' : 'Moksha (End):'}
                          </span>
                          <span className="text-emerald-300 font-semibold">{mokshaVal}</span>
                        </div>
                        <div className="flex justify-between gap-2 pt-1 border-t border-white/10">
                          <span className="text-red-400 font-bold">
                            {language === 'or' ? 'ପାକତ୍ୟାଗ:' : language === 'hi' ? 'सूतक / पाकत्याग:' : 'Sutaka / Pakatyaga:'}
                          </span>
                          <span className="text-red-300 font-bold text-right">{pakatyagaVal}</span>
                        </div>
                      </div>

                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        {language === 'or' ? eclipse.guidelinesOr : language === 'hi' ? eclipse.guidelinesHi : eclipse.guidelinesEn}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

        {/* Mandatory Vedic Panchang & Bank Holiday Legal Disclaimer (collapsible on mobile phones) */}
        <div
          data-testid="calendar-ui-disclaimer"
          className="dj-section-cv p-3.5 sm:p-5 rounded-2xl bg-[#070b18]/90 border border-amber-500/30 text-[11px] sm:text-xs text-slate-300 leading-relaxed space-y-1.5 shadow-inner"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-black text-amber-300 uppercase tracking-wider text-[10.5px] sm:text-xs">
              <Info className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                {language === 'or'
                  ? 'ପ୍ରାମାଣିକ ବୈଦିକ ପଞ୍ଚାଙ୍ଗ ଓ ସରକାରୀ ଛୁଟି ବିଧିବଦ୍ଧ ସୂଚନା (Disclaimer)'
                  : language === 'hi'
                  ? 'वैदिक पंचांग एवं शासकीय/बैंक अवकाश अस्वीकरण (Disclaimer)'
                  : 'Vedic Panchang, Astronomical & Bank Holiday Disclaimer'}
              </span>
            </div>
            {isMobileViewport && (
              <button
                type="button"
                onClick={() => setDisclaimerOpenMobile((v) => !v)}
                aria-expanded={disclaimerOpenMobile}
                className="px-2 py-1 rounded-lg bg-white/5 border border-amber-500/30 text-[10px] font-bold text-amber-300 shrink-0 cursor-pointer"
              >
                {disclaimerOpenMobile
                  ? language === 'or' ? 'ଲୁଚାନ୍ତୁ' : language === 'hi' ? 'छुपाएं' : 'Hide'
                  : language === 'or' ? 'ପଢ଼ନ୍ତୁ' : language === 'hi' ? 'पढ़ें' : 'Read'}
              </button>
            )}
          </div>
          {(!isMobileViewport || disclaimerOpenMobile) && (
          <>
          <p>
            {language === 'or'
              ? 'ଏହି କ୍ୟାଲେଣ୍ଡରର ସମସ୍ତ ସୂର୍ଯ୍ୟୋଦୟ, ସୂର୍ଯ୍ୟାସ୍ତ, ତିଥି, ନକ୍ଷତ୍ର, ଯୋଗ, କରଣ, ମୁହୂର୍ତ୍ତ ଓ ଗ୍ରହଣ ତଥ୍ୟ ଚିତ୍ରା-ପକ୍ଷ ଲାହିଡ଼ୀ ଅୟନାଂଶ ଏବଂ ଆପଣଙ୍କ ଚୟନିତ ଜିଲ୍ଲା/ସହରର ପ୍ରକୃତ ଅକ୍ଷାଂଶ-ଦ୍ରାଘିମାରୁ ଗଣିତ। ବିଭିନ୍ନ ଆଞ୍ଚଳିକ ପଞ୍ଚାଙ୍ଗ, ମନ୍ଦିର ଓ ସାମ୍ପ୍ରଦାୟିକ ପରମ୍ପରା ଅନୁସାରେ ଉଦୟ-ତିଥି ବା ବ୍ରତ ପାଳନରେ କିଛି ଘଣ୍ଟାର ଭିନ୍ନତା ରହିପାରେ।'
              : language === 'hi'
              ? 'इस कैलेंडर के सभी सूर्योदय, सूर्यास्त, तिथि, नक्षत्र, योग, करण, शुभ मुहूर्त एवं ग्रहण विवरण चित्रा-पक्ष लाहिड़ी अयनांश तथा आपके चुने हुए राज्य/ज़िले के वास्तविक अक्षांश-देशांतर के आधार पर गणित हैं। क्षेत्रीय मतांतर व उदया-तिथि नियमों के कारण कुछ व्रत/पर्वों में स्थानीय भिन्नता संभव है।'
              : 'All sunrise/sunset times, Tithis, Nakshatras, Muhurtas, and eclipse windows are calculated astronomically using Chitra-Paksha Lahiri Ayanamsa for your selected District/City coordinates. Regional Panchang traditions (Amanta vs. Purnimanta vs. Solar) and local sunrise boundaries may cause minor observance variations.'}
          </p>
          <p className="text-slate-400">
            {language === 'or'
              ? 'ବିବାହ, ଉପନୟନ, ଗୃହପ୍ରବେଶ କିମ୍ବା ଶ୍ରାଦ୍ଧ କର୍ମ ପାଇଁ ଦୟାକରି ସ୍ଥାନୀୟ ବିଦ୍ୱାନ୍ ପଣ୍ଡିତଙ୍କ ସହିତ ପରାମର୍ଶ କରନ୍ତୁ। ସରକାରୀ ଓ ବ୍ୟାଙ୍କ ଛୁଟି (RBI ୨ୟ/୪ର୍ଥ ଶନିବାର ସମେତ) କେବଳ ସୂଚନା ପାଇଁ — ଅନ୍ତିମ ନିଶ୍ଚିତତା ପାଇଁ ସମ୍ବନ୍ଧିତ ରାଜ୍ୟ ସରକାରୀ ଗେଜେଟ୍ ଓ RBI ତାଲିକା ଯାଞ୍ଚ କରନ୍ତୁ।'
              : language === 'hi'
              ? 'विवाह, उपनयन, गृहप्रवेश आदि विशेष मांगलिक कर्मों से पूर्व कृपया स्थानीय विद्वान आचार्य से परामर्श अवश्य लें। सरकारी व बैंक अवकाश (RBI द्वितीय/चतुर्थ शनिवार सहित) केवल मार्गदर्शन हेतु हैं — अंतिम पुष्टि के लिए संबंधित राज्य राजपत्र व RBI अधिसूचना देखें।'
              : 'Please consult a qualified local Acharya/Priest before finalizing auspicious ceremonies (Vivaha, Upanayana, Vrata Parana). Listed Government and RBI Bank Holidays (including 2nd & 4th Saturdays) are indicative only; always verify regional gazetted or discretionary notifications with your State Gazette and bank branch.'}
          </p>
          </>
          )}
        </div>

        {/* Sacred Services Portal (Seva Mandala 9-Feature Explorer — Desktop/SSR below Calendar; NavigationBar covers Mobile) */}
        {!isMobileViewport && (
        <div className="pt-2 dj-section-cv">
          <SevaMandala language={language} isOdishaState={isOdishaState} />
        </div>
        )}
      </div>
    </div>

    <AllIndiaLocationPickerModal
      open={isDistrictPickerOpen}
      onClose={() => setIsDistrictPickerOpen(false)}
      language={language}
      currentLocation={selectedCity}
      onSelectLocation={(loc) => applySelectedLocation(loc)}
      mode="pin"
    />

    <LaunchSessionAdModal
      open={calendarAdOpen}
      onClose={() => setCalendarAdOpen(false)}
      contextLabel={{
        or: 'ବୈଦିକ କ୍ୟାଲେଣ୍ଡର (୧୯୦୦–୨୧୫୦+) ନିଶୁଳ୍କ ସେବା ପାଇଁ ଏହି ୫ ସେକେଣ୍ଡର ପ୍ରାୟୋଜିତ ବିଜ୍ଞାପନ ଦେଖାଯାଉଛି।',
        hi: 'वैदिक कैलेंडर (१९००–२१५०+) निःशुल्क सेवा हेतु यह ५ सेकंड का संक्षिप्त प्रायोजित विज्ञापन दिखाया जा रहा है।',
        en: 'One brief 5-second session sponsor preview supports free access to the 1900–2150+ Vedic Calendar.',
      }}
      continueLabel={{
        or: 'ବୈଦିକ କ୍ୟାଲେଣ୍ଡର ଦେଖନ୍ତୁ',
        hi: 'वैदिक कैलेंडर देखें',
        en: 'Continue to Vedic Calendar',
      }}
    />
    </>
  );
};
