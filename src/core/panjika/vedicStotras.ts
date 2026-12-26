// Stotras and mantras to read, in Odia, Devanagari and Roman letters (Calendar → Puja guide).
// Only what can be said for sure: source or "traditional", no promises of healing or success.
export interface VedicStotraItem {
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

export const VEDIC_STOTRA_LIST: VedicStotraItem[] = [
  {
    id: 'ashtakam',
    odishaOnly: true,
    nameOr: 'ଶ୍ରୀ ଜଗନ୍ନାଥ ଅଷ୍ଟକମ୍',
    nameHi: 'श्री जगन्नाथ अष्टकम्',
    nameEn: 'Sri Jagannath Ashtakam',
    composerOr: 'ପରମ୍ପରାରେ ଆଦି ଶଙ୍କରାଚାର୍ଯ୍ୟଙ୍କ ରଚନା',
    composerHi: 'परंपरा के अनुसार आदि शंकराचार्य रचित',
    composerEn: 'Traditionally ascribed to Adi Shankaracharya',
    summaryOr: 'ଶ୍ରୀଜଗନ୍ନାଥଙ୍କ ଦର୍ଶନ ପାଇଁ ପ୍ରାର୍ଥନାର ୮ଟି ଶ୍ଳୋକ।',
    summaryHi: 'भगवान श्रीजगन्नाथ के दर्शन की प्रार्थना के ८ श्लोक।',
    summaryEn: 'Eight verses praying for the sight of Lord Jagannath.',
    verses: [
      {
        num: 1,
        textOr: 'କଦାଚିତ୍ କାଳିନ୍ଦୀତଟବିପିନସଙ୍ଗୀତତରଳୋ,\nମୁଦାଭୀରୀନାରୀବଦନକମଳାସ୍ୱାଦମଧୁପଃ।\nରମାଶମ୍ଭୁବ୍ରହ୍ମାମରପତିଗଣେଶାର୍ଚ୍ଚିତପଦୋ,\nଜଗନ୍ନାଥଃ ସ୍ୱାମୀ ନୟନପଥଗାମୀ ଭବତୁ ମେ॥',
        textHi: 'कदाचित् कालिन्दीतटविपिनसङ्गीततरलो,\nमुदाभीरीनारीवदनकमलास्वादमधुपः।\nरमाशम्भुब्रह्मामरपतिगणेशार्चितपदो,\nजगन्नाथः स्वामी नयनपथगामी भवतु मे॥',
        textEn: 'Kadachit Kalindi-tata-vipina-sangita-taralo,\nMudabhirinari-vadana-kamalasvada-madhupah |\nRama-Shambhu-Brahmamarapati-Ganesarchita-pado,\nJagannathah Svami nayana-pathagami bhavatu me ||'
      },
      {
        num: 2,
        textOr: 'ଭୁଜେ ସବ୍ୟେ ବେଣୁଂ ଶିରସି ଶିଖିପିଞ୍ଛଂ କଟିତଟେ,\nଦୁକୂଳଂ ନେତ୍ରାନ୍ତେ ସହଚରକଟାକ୍ଷଂ ବିଦଧତେ।\nସଦା ଶ୍ରୀମଦ୍‌ବୃନ୍ଦାବନବସତିଲୀଳାପରିଚୟୋ,\nଜଗନ୍ନାଥଃ ସ୍ୱାମୀ ନୟନପଥଗାମୀ ଭବତୁ ମେ॥',
        textHi: 'भुजे सव्ये वेणुं शिरसि शिखिपिञ्छं कटितटे,\nदुकूलं नेत्रान्ते सहचरकटाक्षं विदधते।\nसदा श्रीमद्वृन्दावनवसतिलीलापरिचयो,\nजगन्नाथः स्वामी नयनपथगामी भवतु मे॥',
        textEn: 'Bhuje savye venum shirasi shikhi-pincham kati-tate,\nDukulam netrante sahachara-kataksham vidadhate |\nSada Shrimad-Vrindavana-vasati-lila-parichayo,\nJagannathah Svami nayana-pathagami bhavatu me ||'
      },
      {
        num: 3,
        textOr: 'ମହାମ୍ଭୋଧେସ୍ତୀରେ କନକରୁଚିରେ ନୀଳଶିଖରେ,\nବସନ୍ ପ୍ରାସାଦାନ୍ତଃ ସହଜବଳଭଦ୍ରେଣ ବଳିନା।\nସୁଭଦ୍ରାମଧ୍ୟସ୍ଥଃ ସକଳସୁରସେବାବସରଦୋ,\nଜଗନ୍ନାଥଃ ସ୍ୱାମୀ ନୟନପଥଗାମୀ ଭବତୁ ମେ॥',
        textHi: 'महाम्भोधेस्तीरे कनकरुचिरे नीलशिखरे,\nवसन् प्रासादान्तः सहजबलभद्रेण बलिना।\nसुभद्रामध्यस्थः सकलसुरसेवावसरदो,\nजगन्नाथः स्वामी नयनपथगामी भवतु मे॥',
        textEn: 'Mahambhodhes-tire kanaka-ruchire nila-shikhare,\nVasan prasadantah sahaja-Balabhadrena balina |\nSubhadra-madhyasthah sakala-sura-sevavasarado,\nJagannathah Svami nayana-pathagami bhavatu me ||'
      },
      {
        num: 4,
        textOr: 'କୃପାପାରାବାରଃ ସଜଳଜଳଦଶ୍ରେଣିରୁଚିରୋ,\nରମାବାଣୀରାମଃ ସ୍ଫୁରଦମଳପଙ୍କେରୁହମୁଖଃ।\nସୁରେନ୍ଦ୍ରୈରାରାଧ୍ୟଃ ଶ୍ରୁତିଗଣଶିଖାଗୀତଚରିତୋ,\nଜଗନ୍ନାଥଃ ସ୍ୱାମୀ ନୟନପଥଗାମୀ ଭବତୁ ମେ॥',
        textHi: 'कृपापारावारः सजलजलदश्रेणिरुचिरो,\nरमावाणीरामः स्फुरदमलपङ्केरुहमुखः।\nसुरेन्द्रैराराध्यः श्रुतिगणशिखागीतचरितो,\nजगन्नाथः स्वामी नयनपथगामी भवतु मे॥',
        textEn: 'Kripa-paravarah sajala-jalada-shreni-ruchiro,\nRama-Vani-Ramah sphurad-amala-pankeruha-mukhah |\nSurendrair-aradhyah shrutigana-shikhagita-charito,\nJagannathah Svami nayana-pathagami bhavatu me ||'
      },
      {
        num: 5,
        textOr: 'ରଥାରୂଢ଼ୋ ଗଚ୍ଛନ୍ ପଥି ମିଳିତଭୂଦେବପଟଳୈଃ,\nସ୍ତୁତିପ୍ରାଦୁର୍ଭାବଂ ପ୍ରତିପଦମୁପାକର୍ଣ୍ଣ୍ୟ ସଦୟଃ।\nଦୟାସିନ୍ଧୁର୍ବନ୍ଧୁଃ ସକଳଜଗତାଂ ସିନ୍ଧୁସୁତୟା,\nଜଗନ୍ନାଥଃ ସ୍ୱାମୀ ନୟନପଥଗାମୀ ଭବତୁ ମେ॥',
        textHi: 'रथारूढो गच्छन् पथि मिलितभूदेवपटलैः,\nस्तुतिप्रादुर्भावं प्रतिपदमुपाकर्ण्य सदयः।\nदयासिन्धुर्बन्धुः सकलजगतां सिन्धुसुतया,\nजगन्नाथः स्वामी नयनपथगामी भवतु मे॥',
        textEn: 'Ratharudho gachchhan pathi milita-bhudeva-patalaih,\nStuti-pradurbhavam pratipadam upakarnya sadayah |\nDayasindhur-bandhuh sakala-jagatam sindhu-sutaya,\nJagannathah Svami nayana-pathagami bhavatu me ||'
      },
      {
        num: 6,
        textOr: 'ପରଂବ୍ରହ୍ମାପୀଡ଼ଃ କୁବଳୟଦଳୋତ୍ଫୁଲ୍ଲନୟନୋ,\nନିବାସୀ ନୀଳାଦ୍ରୌ ନିହିତଚରଣୋଽନନ୍ତଶିରସି।\nରସାନନ୍ଦୋ ରାଧାସରସବପୁରାଲିଙ୍ଗନସୁଖୋ,\nଜଗନ୍ନାଥଃ ସ୍ୱାମୀ ନୟନପଥଗାମୀ ଭବତୁ ମେ॥',
        textHi: 'परंब्रह्मापीडः कुवलयदलोत्फुल्लनयनो,\nनिवासी नीलाद्रौ निहितचरणोऽनन्तशिरसि।\nरसानन्दो राधासरसवपुरालिङ्गनसुखो,\nजगन्नाथः स्वामी नयनपथगामी भवतु मे॥',
        textEn: 'Parambrahmapidah kuvalaya-dalotphulla-nayano,\nNivasi Niladrau nihita-charano-Ananta-shirasi |\nRasanando Radha-sarasa-vapuralingana-sukho,\nJagannathah Svami nayana-pathagami bhavatu me ||'
      },
      {
        num: 7,
        textOr: 'ନ ବୈ ଯାଚେ ରାଜ୍ୟଂ ନ ଚ କନକମାଣିକ୍ୟବିଭବଂ,\nନ ଯାଚେଽହଂ ରମ୍ୟାଂ ସକଳଜନକାମ୍ୟାଂ ବରବଧୂମ୍।\nସଦା କାଳେ କାଳେ ପ୍ରମଥପତିନା ଗୀତଚରିତୋ,\nଜଗନ୍ନାଥଃ ସ୍ୱାମୀ ନୟନପଥଗାମୀ ଭବତୁ ମେ॥',
        textHi: 'न वै याचे राज्यं न च कनकमाणिक्यविभवं,\nन याचेऽहं रम्यां सकलजनकाम्यां वरवधूम्।\nसदा काले काले प्रमथपतिना गीतचरितो,\nजगन्नाथः स्वामी नयनपथगामी भवतु मे॥',
        textEn: 'Na vai yache rajyam na cha kanaka-manikya-vibhavam,\nNa yache-aham ramyam sakalajana-kamyam vara-vadhum |\nSada kale kale pramathapatina gita-charito,\nJagannathah Svami nayana-pathagami bhavatu me ||'
      },
      {
        num: 8,
        textOr: 'ହର ତ୍ୱଂ ସଂସାରଂ ଦ୍ରୁତତରମସାରଂ ସୁରପତେ,\nହର ତ୍ୱଂ ପାପାନାଂ ବିତତିମପରାଂ ଯାଦବପତେ।\nଅହୋ ଦୀନେଽନାଥେ ନିହିତଚରଣୋ ନିଶ୍ଚିତମିଦଂ,\nଜଗନ୍ନାଥଃ ସ୍ୱାମୀ ନୟନପଥଗାମୀ ଭବତୁ ମେ॥',
        textHi: 'हर त्वं संसारं द्रुततरमसारं सुरपते,\nहर त्वं पापानां विततिमपरां यादवपते।\nअहो दीनेऽनाथे निहितचरणो निश्चितमिदं,\nजगन्नाथः स्वामी नयनपथगामी भवतु मे॥',
        textEn: 'Hara tvam samsaram drutataram asaram surapate,\nHara tvam papanam vitatim aparam Yadavapate |\nAho dine-anathe nihita-charano nishchitam idam,\nJagannathah Svami nayana-pathagami bhavatu me ||'
      }
    ]
  },
  {
    id: 'ganesha_vishnu',
    nameOr: 'ଗଣେଶ-ବିଷ୍ଣୁ ମଙ୍ଗଳାଚରଣ',
    nameHi: 'गणेश-विष्णु मंगलाचरण',
    nameEn: 'Ganesha-Vishnu prayer',
    composerOr: 'ପାରମ୍ପରିକ ମଙ୍ଗଳାଚରଣ',
    composerHi: 'पारंपरिक मंगलाचरण',
    composerEn: 'Traditional opening prayer',
    summaryOr: 'କୌଣସି ପୂଜା ବା ଶୁଭ କାମ ଆରମ୍ଭରେ ବୋଲାଯାଉଥିବା ଦୁଇଟି ଶ୍ଳୋକ।',
    summaryHi: 'पूजा या शुभ काम की शुरुआत में बोले जाने वाले दो श्लोक।',
    summaryEn: 'Two verses said at the start of a puja or any good work.',
    verses: [
      {
        num: 1,
        textOr: 'ବକ୍ରତୁଣ୍ଡ ମହାକାୟ ସୂର୍ଯ୍ୟକୋଟିସମପ୍ରଭ।\nନିର୍ବିଘ୍ନଂ କୁରୁ ମେ ଦେବ ସର୍ବକାର୍ଯ୍ୟେଷୁ ସର୍ବଦା॥',
        textHi: 'वक्रतुण्ड महाकाय सूर्यकोटिसमप्रभ।\nनिर्विघ्नं कुरु मे देव सर्वकार्येषु सर्वदा॥',
        textEn: 'Vakratunda Mahakaya Suryakoti-samaprabha |\nNirvighnam kuru me Deva sarva-karyeshu sarvada ||'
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
    composerOr: 'ଋଗ୍ବେଦ ସଂହିତା (୭.୫୯.୧୨)',
    composerHi: 'ऋग्वेद संहिता (७.५९.१२)',
    composerEn: 'Rigveda Samhita (7.59.12)',
    summaryOr: 'ଭଗବାନ ଶିବଙ୍କ ପ୍ରସିଦ୍ଧ ବୈଦିକ ମନ୍ତ୍ର।',
    summaryHi: 'भगवान शिव का प्रसिद्ध वैदिक मंत्र।',
    summaryEn: 'The well-known Vedic mantra of Lord Shiva.',
    verses: [
      {
        num: 1,
        textOr: 'ଓଁ ତ୍ର୍ୟମ୍ବକଂ ଯଜାମହେ ସୁଗନ୍ଧିଂ ପୁଷ୍ଟିବର୍ଦ୍ଧନମ୍।\nଉର୍ବାରୁକମିବ ବନ୍ଧନାନ୍ମୃତ୍ୟୋର୍ମୁକ୍ଷୀୟ ମାମୃତାତ୍॥',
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
    composerOr: 'ଋଷି ବିଶ୍ୱାମିତ୍ର (ଋଗ୍ବେଦ ୩.୬୨.୧୦)',
    composerHi: 'ऋषि विश्वामित्र (ऋग्वेद ३.६२.१०)',
    composerEn: 'Sage Vishvamitra (Rigveda 3.62.10)',
    summaryOr: 'ସବିତା (ସୂର୍ଯ୍ୟ) ଦେବତାଙ୍କୁ ସଦ୍‌ବୁଦ୍ଧିର ପ୍ରାର୍ଥନା।',
    summaryHi: 'सविता (सूर्य) देव से सद्बुद्धि की प्रार्थना।',
    summaryEn: 'A prayer to Savita, the Sun god, for a clear mind.',
    verses: [
      {
        num: 1,
        textOr: 'ଓଁ ଭୂର୍ଭୁବଃ ସ୍ୱଃ ତତ୍ସବିତୁର୍ବରେଣ୍ୟଂ\nଭର୍ଗୋ ଦେବସ୍ୟ ଧୀମହି ଧିୟୋ ଯୋ ନଃ ପ୍ରଚୋଦୟାତ୍॥',
        textHi: 'ॐ भूर्भुवः स्वः तत्सवितुर्वरेण्यं\nभर्गो देवस्य धीमहि धियो यो नः प्रचोदयात्॥',
        textEn: 'Om Bhur Bhuvah Svah Tat Savitur Varenyam |\nBhargo Devasya Dhimahi Dhiyo Yo Nah Prachodayat ||'
      }
    ]
  },
  {
    id: 'navagraha',
    nameOr: 'ନବଗ୍ରହ ନମସ୍କାର',
    nameHi: 'नवग्रह नमस्कार',
    nameEn: 'Navagraha Namaskara',
    composerOr: 'ପାରମ୍ପରିକ ଶ୍ଳୋକ',
    composerHi: 'पारंपरिक श्लोक',
    composerEn: 'Traditional verse',
    summaryOr: 'ନଅ ଗ୍ରହଙ୍କୁ ଏକାଠି ପ୍ରଣାମ।',
    summaryHi: 'नौ ग्रहों को एक साथ प्रणाम।',
    summaryEn: 'One verse bowing to all nine grahas.',
    verses: [
      {
        num: 1,
        textOr: 'ନମଃ ସୂର୍ଯ୍ୟାୟ ଚନ୍ଦ୍ରାୟ ମଙ୍ଗଳାୟ ବୁଧାୟ ଚ।\nଗୁରୁଶୁକ୍ରଶନିଭ୍ୟଶ୍ଚ ରାହବେ କେତବେ ନମଃ॥',
        textHi: 'नमः सूर्याय चन्द्राय मङ्गलाय बुधाय च।\nगुरुशुक्रशनिभ्यश्च राहवे केतवे नमः॥',
        textEn: 'Namah Suryaya Chandraya Mangalaya Budhaya cha |\nGuru-Shukra-Shanibhyash cha Rahave Ketave namah ||'
      }
    ]
  }
];
