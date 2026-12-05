// ============================================================================
//  DAILY COMPLETE BHAGAVAD GITA SHLOKA ENGINE
//  • 36 Authentic, Complete 4-Pada (2-Line) Shlokas spanning all key chapters
//  • Deterministic Daily Rotation by Absolute Civil Day (Future-Proof 1950–2100+)
//  • Pure Trilingual Script Separation (Odia Sanskrit, Devanagari, Roman/English)
// ============================================================================
import { getIstCivilDateParts } from '../astronomy/istTime';

export interface DailyGitaShloka {
  chap: number;
  verse: number;
  saOr: string;
  saHi: string;
  saEn: string;
  meaningOr: string;
  meaningHi: string;
  meaningEn: string;
}

export const DAILY_GITA_SHLOKAS: readonly DailyGitaShloka[] = [
  {
    chap: 2,
    verse: 47,
    saOr: 'କର୍ମଣ୍ୟେବାଧିକାରସ୍ତେ ମା ଫଳେଷୁ କଦାଚନ।\nମା କର୍ମଫଳହେତୁର୍ଭୂର୍ମା ତେ ସଙ୍ଗୋଽସ୍ତ୍ୱକର୍ମଣି॥',
    saHi: 'कर्मण्येवाधिकारस्ते मा फलेषु कदाचन।\nमा कर्मफलहेतुर्भूर्मा ते सङ्गोऽस्त्वकर्मणि॥',
    saEn: 'Karmanye vadhikaraste ma phaleshu kadachana,\nMa karmaphalaheturbhur ma te sango’stvakarmaṇi.',
    meaningOr: 'କେବଳ କର୍ତ୍ତବ୍ୟ କର୍ମ କରିବାରେ ତୁମର ଅଧିକାର ଅଛି, ଫଳରେ କେବେ ନୁହେଁ। କର୍ମଫଳର ଆସକ୍ତି ରଖ ନାହିଁ ଏବଂ ଅକର୍ମଣ୍ୟତା ପ୍ରତି ମଧ୍ୟ ଆସକ୍ତ ହୁଅ ନାହିଁ।',
    meaningHi: 'तुम्हारा अधिकार केवल कर्तव्य कर्म करने में है, फल में कभी नहीं। तुम कर्मफल के हेतु मत बनो और अकर्मण्यता में भी तुम्हारी आसक्ति न हो।',
    meaningEn: 'You have a right to perform your prescribed duty alone, never to its fruits. Let not the fruit of action be your motive, nor let your attachment be to inaction.',
  },
  {
    chap: 4,
    verse: 7,
    saOr: 'ଯଦା ଯଦା ହି ଧର୍ମସ୍ୟ ଗ୍ଳାନିର୍ଭବତି ଭାରତ।\nଅଭ୍ୟୁତ୍ଥାନମଧର୍ମସ୍ୟ ତଦାତ୍ମାନଂ ସୃଜାମ୍ୟହମ୍॥',
    saHi: 'यदा यदा हि धर्मस्य ग्लानिर्भवति भारत।\nअभ्युत्थानमधर्मस्य तदात्मानं सृजाम्यहम्॥',
    saEn: 'Yada yada hi dharmasya glanir bhavati bharata,\nAbhyutthanam adharmasya tadatmanam srijamy aham.',
    meaningOr: 'ହେ ଭାରତ! ଯେବେ ଯେବେ ଧର୍ମର ହାନି ହୁଏ ଏବଂ ଅଧର୍ମର ଅଭ୍ୟୁତ୍ଥାନ ହୁଏ, ସେତେବେଳେ ମୁଁ ନିଜେ ସ୍ୱରୂପ ଧାରଣ କରି ଅବତରଣ କରେ।',
    meaningHi: 'हे भारत! जब-जब धर्म की हानि और अधर्म की वृद्धि होती है, तब-तब मैं स्वयं अपना रूप प्रकट करता हूँ।',
    meaningEn: 'Whenever there is a decline in righteousness and a rise of unrighteousness, O Bharata, then I manifest Myself.',
  },
  {
    chap: 4,
    verse: 8,
    saOr: 'ପରିତ୍ରାଣାୟ ସାଧୂନାଂ ବିନାଶାୟ ଚ ଦୁଷ୍କୃତାମ୍।\nଧର୍ମସଂସ୍ଥାପନାର୍ଥାୟ ସମ୍ଭବାମି ଯୁଗେ ଯୁଗେ॥',
    saHi: 'परित्राणाय साधूनां विनाशाय च दुष्कृताम्।\nधर्मसंस्थापनार्थाय सम्भवामि युगे युगे॥',
    saEn: 'Paritranaya sadhunam vinashaya cha dushkritam,\nDharmasamsthapanarthaya sambhavami yuge yuge.',
    meaningOr: 'ସାଧୁଜନଙ୍କ ପରିତ୍ରାଣ, ଦୁଷ୍ଟମାନଙ୍କର ବିନାଶ ଏବଂ ଧର୍ମର ପୁନଃସଂସ୍ଥାପନ ନିମନ୍ତେ ମୁଁ ଯୁଗେ ଯୁଗେ ଅବତୀର୍ଣ୍ଣ ହୁଏ।',
    meaningHi: 'साधुजनों के उद्धार, दुष्टों के विनाश और धर्म की पुनः स्थापना के लिए मैं युग-युग में अवतरित होता हूँ।',
    meaningEn: 'For the protection of the virtuous, the destruction of the wicked, and the re-establishment of Dharma, I appear age after age.',
  },
  {
    chap: 2,
    verse: 48,
    saOr: 'ଯୋଗସ୍ଥଃ କୁରୁ କର୍ମାଣି ସଙ୍ଗଂ ତ୍ୟକ୍ତ୍ୱା ଧନଞ୍ଜୟ।\nସିଦ୍ଧ୍ୟସିଦ୍ଧ୍ୟୋଃ ସମୋ ଭୂତ୍ୱା ସମତ୍ୱଂ ଯୋଗ ଉଚ୍ୟତେ॥',
    saHi: 'योगस्थः कुरु कर्माणि सङ्गं त्यक्त्वा धनञ्जय।\nसिद्ध्यसिद्ध्योः समो भूत्वा समत्वं योग उच्यते॥',
    saEn: 'Yogasthah kuru karmani sangam tyaktva dhananjaya,\nSiddhyasiddhyoh samo bhutva samatvam yoga uchyate.',
    meaningOr: 'ହେ ଧନଞ୍ଜୟ! ଆସକ୍ତି ତ୍ୟାଗ କରି ସଫଳତା ଓ ବିଫଳତାରେ ସମଭାବ ରଖି ଯୋଗସ୍ଥ ହୋଇ କର୍ମ କର। ଏହି ସମତ୍ୱ ଭାବକୁ ହିଁ ଯୋଗ କୁହାଯାଏ।',
    meaningHi: 'हे धनञ्जय! आसक्ति त्यागकर सिद्धि और असिद्धि में समान भाव रखते हुए योगस्थ होकर कर्म करो। यही समत्व योग कहलाता है।',
    meaningEn: 'Be steadfast in Yoga, O Arjuna; perform your duty abandoning attachment and remaining balanced in success and failure. Such equanimity is called Yoga.',
  },
  {
    chap: 6,
    verse: 19,
    saOr: 'ଯଥା ଦୀପୋ ନିବାତସ୍ଥୋ ନେଙ୍ଗତେ ସୋପମା ସ୍ମୃତା।\nଯୋଗିନୋ ଯତଚିତ୍ତସ୍ୟ ଯୁଞ୍ଜତୋ ଯୋଗମାତ୍ମନଃ॥',
    saHi: 'यथा दीपो निवातस्थो नेङ्गते सोपमा स्मृता।\nयोगिनो यतचित्तस्य युञ्जतो योगमात्मनः॥',
    saEn: 'Yatha dipo nivatastho nengate sopama smrita,\nYogino yatachittasya yunjato yogam atmanah.',
    meaningOr: 'ବାୟୁହୀନ ସ୍ଥାନରେ ରଖାଯାଇଥିବା ଦୀପର ଶିଖା ଯେପରି ନିଶ୍ଚଳ ରହେ, ଆତ୍ମଯୋଗରେ ଲୀନ ସଂଯତଚିତ୍ତ ଯୋଗୀର ମନ ସେହିପରି ସ୍ଥିର ରହେ।',
    meaningHi: 'जिस प्रकार वायुरहित स्थान में रखा दीपक बिना हिले स्थिर जलता है, उसी प्रकार आत्म-योग में स्थित संयमी योगी का चित्त स्थिर रहता है।',
    meaningEn: 'As a lamp in a windless place does not flicker — such is the likeness of the disciplined yogi absorbed in meditation upon the Self.',
  },
  {
    chap: 2,
    verse: 20,
    saOr: 'ନ ଜାୟତେ ମ୍ରିୟତେ ବା କଦାଚିନ୍ନାୟଂ ଭୂତ୍ୱା ଭବିତା ବା ନ ଭୂୟଃ।\nଅଜୋ ନିତ୍ୟଃ ଶାଶ୍ୱତୋଽୟଂ ପୁରାଣୋ ନ ହନ୍ୟତେ ହନ୍ୟମାନେ ଶରୀରେ॥',
    saHi: 'न जायते म्रियते वा कदाचिन्नायं भूत्वा भविता वा न भूयः।\nअजो नित्यः शाश्वतोऽयं पुराणो न हन्यते हन्यमाने शरीरे॥',
    saEn: 'Na jayate mriyate va kadachin nayam bhutva bhavita va na bhuyah,\nAjo nityah shashvato’yam purano na hanyate hanyamane sharire.',
    meaningOr: 'ଆତ୍ମା କେବେ ଜନ୍ମେ ନାହିଁ କିମ୍ବା ମରେ ନାହିଁ। ଏହା ଅଜନ୍ମା, ନିତ୍ୟ, ଶାଶ୍ୱତ ଓ ପୁରାତନ; ଶରୀର ନଷ୍ଟ ହେଲେ ମଧ୍ୟ ଆତ୍ମା କେବେ ନଷ୍ଟ ହୁଏ ନାହିଁ।',
    meaningHi: 'आत्मा न कभी जन्मती है और न कभी मरती है। यह अजन्मा, नित्य, शाश्वत और पुरातन है; शरीर के नाश होने पर भी इसका नाश नहीं होता।',
    meaningEn: 'The soul is never born nor does it ever die. Unborn, eternal, permanent, and primeval, it is not slain when the body is slain.',
  },
  {
    chap: 2,
    verse: 22,
    saOr: 'ବାସାଂସି ଜୀର୍ଣ୍ଣାନି ଯଥା ବିହାୟ ନବାନି ଗୃହ୍ଣାତି ନରୋଽପରାଣି।\nତଥା ଶରୀରାଣି ବିହାୟ ଜୀର୍ଣ୍ଣାନ୍ୟନ୍ୟାନି ସଂଯାତି ନବାନି ଦେହୀ॥',
    saHi: 'वासांसि जीर्णानि यथा विहाय नवानि गृह्णाति नरोऽपराणि।\nतथा शरीराणि विहाय जीर्णान्यन्यानि संयाति नवानि देही॥',
    saEn: 'Vasamsi jirnani yatha vihaya navani grihnati naro’parani,\nTatha sharirani vihaya jirnany anyani samyati navani dehi.',
    meaningOr: 'ମନୁଷ୍ୟ ଯେପରି ପୁରୁଣା ବସ୍ତ୍ର ତ୍ୟାଗ କରି ନୂତନ ବସ୍ତ୍ର ପରିଧାନ କରେ, ଆତ୍ମା ସେହିପରି ଜୀର୍ଣ୍ଣ ଶରୀର ଛାଡ଼ି ନୂତନ ଶରୀର ଧାରଣ କରେ।',
    meaningHi: 'जैसे मनुष्य पुराने वस्त्र त्यागकर नए वस्त्र धारण करता है, वैसे ही जीवात्मा जीर्ण शरीर को त्यागकर नया शरीर ग्रहण करती है।',
    meaningEn: 'Just as a person casts off worn-out garments and puts on new ones, so the embodied soul leaves worn-out bodies and enters new ones.',
  },
  {
    chap: 2,
    verse: 14,
    saOr: 'ମାତ୍ରାସ୍ପର୍ଶାସ୍ତୁ କୌନ୍ତେୟ ଶୀତୋଷ୍ଣସୁଖଦୁଃଖଦାଃ।\nଆଗମାପାୟିନୋଽନିତ୍ୟାସ୍ତାଂସ୍ତିତିକ୍ଷସ୍ୱ ଭାରତ॥',
    saHi: 'मात्रास्पर्शास्तु कौन्तेय शीतोष्णसुखदुःखदाः।\nआगमापायिनोऽनित्यास्तांस्तितिक्षस्व भारत॥',
    saEn: 'Matrasparshas tu kaunteya shitoshna-sukha-duhkhadah,\nAgamapayino’nityas tams titikshasva bharata.',
    meaningOr: 'ହେ କୌନ୍ତେୟ! ଇନ୍ଦ୍ରିୟ ଓ ବିଷୟର ସଂଯୋଗ ଶୀତ-ଉଷ୍ଣ ଓ ସୁଖ-ଦୁଃଖ ପ୍ରଦାନ କରେ। ଏଗୁଡ଼ିକ ଆସନ୍ତି ଓ ଯାଆନ୍ତି ତଥା ଅନିତ୍ୟ; ତେଣୁ ଧୈର୍ଯ୍ୟର ସହ ସହନ କର।',
    meaningHi: 'हे कौन्तेय! इंद्रिय और विषयों के संयोग शीत-उष्ण व सुख-दुःख देने वाले हैं। ये आने-जाने वाले और अनित्य हैं, अतः इन्हें धैर्य से सहन करो।',
    meaningEn: 'Contact of the senses with their objects brings heat and cold, pleasure and pain. They come and go and are impermanent — endure them bravely, O Bharata.',
  },
  {
    chap: 2,
    verse: 50,
    saOr: 'ବୁଦ୍ଧିଯୁକ୍ତୋ ଜହାତୀହ ଉଭେ ସୁକୃତଦୁଷ୍କୃତେ।\nତସ୍ମାଦ୍ୟୋଗାୟ ଯୁଜ୍ୟସ୍ୱ ଯୋଗଃ କର୍ମସୁ କୌଶଳମ୍॥',
    saHi: 'बुद्धियुक्तो जहातीह उभे सुकृतदुष्कृते।\nतस्माद्योगाय युज्यस्व योगः कर्मसु कौशलम्॥',
    saEn: 'Buddhiyukto jahatiha ubhe sukrita-dushkrite,\nTasmad yogaya yujyasva yogah karmasu kaushalam.',
    meaningOr: 'ସମବୁଦ୍ଧିଯୁକ୍ତ ବ୍ୟକ୍ତି ଏହି ଜୀବନରେ ପୁଣ୍ୟ ଓ ପାପ ଉଭୟର ବନ୍ଧନରୁ ମୁକ୍ତ ହୁଏ। ତେଣୁ ଯୋଗରେ ନିଯୁକ୍ତ ହୁଅ — କର୍ମରେ କୁଶଳତା ହିଁ ଯୋଗ।',
    meaningHi: 'समबुद्धियुक्त मनुष्य इसी लोक में पुण्य और पाप दोनों के बंधन से मुक्त हो जाता है। अतः योग में लग जाओ — कर्मों में कुशलता ही योग है।',
    meaningEn: 'One endowed with wisdom casts off both good and bad reactions in this very life. Therefore devote yourself to Yoga — Yoga is excellence in action.',
  },
  {
    chap: 2,
    verse: 62,
    saOr: 'ଧ୍ୟାୟତୋ ବିଷୟାନ୍ ପୁଂସଃ ସଙ୍ଗସ୍ତେଷୂପଜାୟତେ।\nସଙ୍ଗାତ୍ ସଞ୍ଜାୟତେ କାମଃ କାମାତ୍ କ୍ରୋଧୋଽଭିଜାୟତେ॥',
    saHi: 'ध्यायतो विषयान्पुंसः सङ्गस्तेषूपजायते।\nसङ्गात्सञ्जायते कामः कामात्क्रोधोऽभिजायते॥',
    saEn: 'Dhyayato vishayan pumsah sangas teshupajayate,\nSangat sanjayate kamah kamat krodho’bhijayate.',
    meaningOr: 'ବିଷୟବାସନା ବିଷୟରେ ନିରନ୍ତର ଚିନ୍ତା କଲେ ସେଥିରେ ଆସକ୍ତି ଜନ୍ମେ, ଆସକ୍ତିରୁ କାମନା ଉତ୍ପନ୍ନ ହୁଏ ଏବଂ କାମନା ବାଧାପ୍ରାପ୍ତ ହେଲେ କ୍ରୋଧ ଜନ୍ମେ।',
    meaningHi: 'विषयों का निरंतर चिंतन करने से उनमें आसक्ति उत्पन्न होती है, आसक्ति से कामना जन्म लेती है और कामना से क्रोध उत्पन्न होता है।',
    meaningEn: 'While contemplating objects of the senses, attachment develops; from attachment springs desire, and from unfulfilled desire arises anger.',
  },
  {
    chap: 2,
    verse: 70,
    saOr: 'ଆପୂର୍ଯ୍ୟମାଣମଚଳପ୍ରତିଷ୍ଠଂ ସମୁଦ୍ରମାପଃ ପ୍ରବିଶନ୍ତି ଯଦ୍ୱତ୍।\nତଦ୍ୱତ୍ କାମା ଯଂ ପ୍ରବିଶନ୍ତି ସର୍ବେ ସ ଶାନ୍ତିମାପ୍ନୋତି ନ କାମକାମୀ॥',
    saHi: 'आपूर्यमाणमचलप्रतिष्ठं समुद्रमापः प्रविशन्ति यद्वत्।\nतद्वत्कामा यं प्रविशन्ति सर्वे स शान्तिमाप्नोति न कामकामी॥',
    saEn: 'Apuryamanam achalapratishtham samudram apah pravishanti yadvat,\nTadvat kama yam pravishanti sarve sa shantim apnoti na kamakami.',
    meaningOr: 'ସମସ୍ତ ନଦୀର ଜଳ ପ୍ରବେଶ କଲେ ମଧ୍ୟ ସମୁଦ୍ର ଯେପରି ଅଚଳ ଓ ଶାନ୍ତ ରହେ, ସମସ୍ତ ଇଚ୍ଛା ମଧ୍ୟରେ ଅବିଚଳିତ ବ୍ୟକ୍ତି ହିଁ ପରମ ଶାନ୍ତି ଲାଭ କରେ।',
    meaningHi: 'जैसे समस्त नदियों का जल मिलने पर भी समुद्र शांत व स्थिर रहता है, वैसे ही सभी कामनाओं के मध्य विचलित न होने वाला व्यक्ति परम शांति पाता है।',
    meaningEn: 'As rivers flow into the ever-full, unmoving ocean without disturbing it, so one into whom all desires enter without agitation attains supreme peace.',
  },
  {
    chap: 3,
    verse: 19,
    saOr: 'ତସ୍ମାଦସକ୍ତଃ ସତତଂ କାର୍ଯ୍ୟଂ କର୍ମ ସମାଚର।\nଅସକ୍ତୋ ହ୍ୟାଚରନ୍ କର୍ମ ପରମାପ୍ନୋତି ପୂରୁଷଃ॥',
    saHi: 'तस्मादसक्तः सततं कार्यं कर्म समाचर।\nअसक्तो ह्याचरन्कर्म परमाप्नोति पूरुषः॥',
    saEn: 'Tasmad asaktah satatam karyam karma samachara,\nAsakto hy acharan karma param apnoti purushah.',
    meaningOr: 'ତେଣୁ ସର୍ବଦା ଅନାସକ୍ତ ହୋଇ ନିଜ କର୍ତ୍ତବ୍ୟ କର୍ମ ଉତ୍ତମ ରୂପେ ସମ୍ପାଦନ କର; କାରଣ ନିଷ୍କାମ କର୍ମ ଦ୍ୱାରା ହିଁ ମନୁଷ୍ୟ ପରମ ପଦ ଲାଭ କରେ।',
    meaningHi: 'अतः सदा अनासक्त होकर अपना कर्तव्य कर्म भली-भाँति करो; क्योंकि अनासक्त भाव से कर्म करते हुए मनुष्य परम पद को प्राप्त करता है।',
    meaningEn: 'Therefore, without attachment, constantly perform your duty as work that must be done; by acting without attachment, one attains the Supreme.',
  },
  {
    chap: 3,
    verse: 21,
    saOr: 'ଯଦ୍ୟଦାଚରତି ଶ୍ରେଷ୍ଠସ୍ତତ୍ତଦେବେତରୋ ଜନଃ।\nସ ଯତ୍ ପ୍ରମାଣଂ କୁରୁତେ ଲୋକସ୍ତଦନୁବର୍ତ୍ତତେ॥',
    saHi: 'यद्यदाचरति श्रेष्ठस्तत्तदेवेतरो जनः।\nस यत्प्रमाणं कुरुते लोकस्तदनुवर्तते॥',
    saEn: 'Yad yad acharati shreshthas tat tad evetaro janah,\nSa yat pramanam kurute lokas tad anuvartate.',
    meaningOr: 'ଶ୍ରେଷ୍ଠ ବ୍ୟକ୍ତି ଯାହା ଆଚରଣ କରନ୍ତି, ସାଧାରଣ ଜନତା ତାହା ଅନୁସରଣ କରନ୍ତି। ସେ ଯେଉଁ ଆଦର୍ଶ ସ୍ଥାପନ କରନ୍ତି, ସମଗ୍ର ସମାଜ ସେହି ପଥରେ ଚାଲେ।',
    meaningHi: 'श्रेष्ठ पुरुष जैसा आचरण करते हैं, अन्य लोग भी वैसा ही आचरण करते हैं। वे जो आदर्श स्थापित करते हैं, सारा समाज उसी का अनुसरण करता है।',
    meaningEn: 'Whatever a noble leader does, others follow; whatever standards they set by exemplary acts, the whole world pursues.',
  },
  {
    chap: 3,
    verse: 35,
    saOr: 'ଶ୍ରେୟାନ୍ ସ୍ୱଧର୍ମୋ ବିଗୁଣଃ ପରଧର୍ମାତ୍ ସ୍ୱନୁଷ୍ଠିତାତ୍।\nସ୍ୱଧର୍ମେ ନିଧନଂ ଶ୍ରେୟଃ ପରଧର୍ମୋ ଭୟାବହଃ॥',
    saHi: 'श्रेयान्स्वधर्मो विगुणः परधर्मात्स्वनुष्ठितात्।\nस्वधर्मे निधनं श्रेयः परधर्मो भयावहः॥',
    saEn: 'Shreyan svadharmo vigunah paradharmat svanushthitat,\nSvadharme nidhanam shreyah paradharmo bhayavahah.',
    meaningOr: 'ଉତ୍ତମ ରୂପେ ଅନୁଷ୍ଠିତ ପରଧର୍ମ ଅପେକ୍ଷା ସାମାନ୍ୟ ତ୍ରୁଟିଯୁକ୍ତ ନିଜର ସ୍ୱଧର୍ମ ଶ୍ରେୟସ୍କର। ସ୍ୱଧର୍ମ ପାଳନରେ ପ୍ରାଣତ୍ୟାଗ ମଧ୍ୟ ମଙ୍ଗଳମୟ।',
    meaningHi: 'अच्छी तरह किए गए परधर्म की अपेक्षा गुणरहित अपना स्वधर्म ही श्रेष्ठ है। स्वधर्म के पालन में मृत्यु भी कल्याणकारी है।',
    meaningEn: 'Better is one’s own duty, though imperfectly performed, than the duty of another well performed. Fulfillment in one’s own path is blessed.',
  },
  {
    chap: 4,
    verse: 38,
    saOr: 'ନ ହି ଜ୍ଞାନେନ ସଦୃଶଂ ପବିତ୍ରମିହ ବିଦ୍ୟତେ।\nତତ୍ ସ୍ୱୟଂ ଯୋଗସଂସିଦ୍ଧଃ କାଳେନାତ୍ମନି ବିନ୍ଦତି॥',
    saHi: 'न हि ज्ञानेन सदृशं पवित्रमिह विद्यते।\nतत्स्वयं योगसंसिद्धः कालेनात्मनि विन्दति॥',
    saEn: 'Na hi jnanena sadrisham pavitram iha vidyate,\nTat svayam yogasamsiddhah kalenatmani vindati.',
    meaningOr: 'ଏହି ସଂସାରରେ ଜ୍ଞାନ ସଦୃଶ ପବିତ୍ର ବସ୍ତୁ ଆଉ କିଛି ନାହିଁ। କର୍ମଯୋଗରେ ସିଦ୍ଧ ସାଧକ ସମୟକ୍ରମେ ସେହି ଦିବ୍ୟ ଜ୍ଞାନକୁ ନିଜ ଅନ୍ତରରେ ଲାଭ କରନ୍ତି।',
    meaningHi: 'इस संसार में ज्ञान के समान पवित्र करने वाला कुछ भी नहीं है। योग में सिद्ध हुआ साधक समय के साथ उसे स्वयं अपने भीतर पा लेता है।',
    meaningEn: 'In this world there is nothing as purifying as transcendental knowledge. One perfected in Yoga discovers it in due course within their own heart.',
  },
  {
    chap: 4,
    verse: 39,
    saOr: 'ଶ୍ରଦ୍ଧାବାନ୍ ଲଭତେ ଜ୍ଞାନଂ ତତ୍ପରଃ ସଂଯତେନ୍ଦ୍ରିୟଃ।\nଜ୍ଞାନଂ ଲବ୍ଧ୍ୱା ପରାଂ ଶାନ୍ତିମଚିରେଣାଧିଗଚ୍ଛତି॥',
    saHi: 'श्रद्धावान्लभते ज्ञानं तत्परः संयतेन्द्रियः।\nज्ञानं लब्ध्वा परां शान्तिमचिरेणाधिगच्छति॥',
    saEn: 'Shraddhavan labhate jnanam tatparah samyatendriyah,\nJnanam labdhva param shantim achirenadhigachchhati.',
    meaningOr: 'ଶ୍ରଦ୍ଧାବାନ, ସାଧନାତତ୍ପର ଓ ଜିତେନ୍ଦ୍ରିୟ ବ୍ୟକ୍ତି ଦିବ୍ୟ ଜ୍ଞାନ ଲାଭ କରନ୍ତି ଏବଂ ଜ୍ଞାନ ପ୍ରାପ୍ତ ହୋଇ ଶୀଘ୍ର ପରମ ଶାନ୍ତି ଲାଭ କରନ୍ତି।',
    meaningHi: 'श्रद्धावान, साधना में तत्पर और जितेंद्रिय मनुष्य ज्ञान प्राप्त करता है, तथा ज्ञान पाकर शीघ्र ही परम शांति को प्राप्त होता है।',
    meaningEn: 'One who has deep faith, dedication, and mastery over the senses attains wisdom, and upon attaining wisdom swiftly reaches supreme peace.',
  },
  {
    chap: 5,
    verse: 10,
    saOr: 'ବ୍ରହ୍ମଣ୍ୟାଧାୟ କର୍ମାଣି ସଙ୍ଗଂ ତ୍ୟକ୍ତ୍ୱା କରୋତି ଯଃ।\nଲିପ୍ୟତେ ନ ସ ପାପେନ ପଦ୍ମପତ୍ରମିବାମ୍ଭସା॥',
    saHi: 'ब्रह्मण्याधाय कर्माणि सङ्गं त्यक्त्वा करोति यः।\nलिप्यते न स पापेन पद्मपत्रमिवाम्भसा॥',
    saEn: 'Brahmany adhaya karmani sangam tyaktva karoti yah,\nLipyate na sa papena padmapatram ivambhasa.',
    meaningOr: 'ଯେ ସମସ୍ତ କର୍ମକୁ ପରମବ୍ରହ୍ମଙ୍କୁ ଅର୍ପଣ କରି ଅନାସକ୍ତ ଭାବେ କର୍ମ କରନ୍ତି, ପଦ୍ମପତ୍ରରେ ଜଳ ନ ଲାଗିବା ପରି ତାଙ୍କୁ ପାପ ସ୍ପର୍ଶ କରିପାରେ ନାହିଁ।',
    meaningHi: 'जो सभी कर्म परमात्मा को अर्पित कर आसक्ति त्यागकर कर्म करता है, वह कमल के पत्ते पर जल के समान पाप से अछूता रहता है।',
    meaningEn: 'One who dedicates all actions to the Supreme and acts without attachment is untouched by sin, just as a lotus leaf remains untouched by water.',
  },
  {
    chap: 5,
    verse: 18,
    saOr: 'ବିଦ୍ୟାବିନୟସମ୍ପନ୍ନେ ବ୍ରାହ୍ମଣେ ଗବି ହସ୍ତିନି।\nଶୁନି ଚୈବ ଶ୍ୱପାକେ ଚ ପଣ୍ଡିତାଃ ସମଦର୍ଶିନଃ॥',
    saHi: 'विद्याविनयसम्पन्ने ब्राह्मणे गवि हस्तिनि।\nशुनि चैव श्वपाके च पण्डिताः समदर्शिनः॥',
    saEn: 'Vidya-vinaya-sampanne brahmane gavi hastini,\nShuni chaiva shvapake cha panditah samadarshinah.',
    meaningOr: 'ପ୍ରକୃତ ଜ୍ଞାନୀ ପଣ୍ଡିତ ବିଦ୍ୟା-ବିନୟ ସମ୍ପନ୍ନ ବ୍ରାହ୍ମଣ, ଗାଈ, ହାତୀ ଏବଂ ସମସ୍ତ ପ୍ରାଣୀଙ୍କ ମଧ୍ୟରେ ଏକ ପରମାତ୍ମାଙ୍କୁ ସମଦୃଷ୍ଟିରେ ଦର୍ଶନ କରନ୍ତି।',
    meaningHi: 'सच्चे ज्ञानी विद्या-विनय संपन्न ब्राह्मण, गाय, हाथी और समस्त प्राणियों में एक ही परमात्मा को समदृष्टि से देखते हैं।',
    meaningEn: 'The truly wise see with equal vision the same Divine Spirit in a learned, humble sage, a cow, an elephant, and all living beings alike.',
  },
  {
    chap: 6,
    verse: 5,
    saOr: 'ଉଦ୍ଧରେଦାତ୍ମନାତ୍ମାନଂ ନାତ୍ମାନମବସାଦୟେତ୍।\nଆତ୍ମୈବ ହ୍ୟାତ୍ମନୋ ବନ୍ଧୁରାତ୍ମୈବ ରିପୁରାତ୍ମନଃ॥',
    saHi: 'उद्धरेदात्मनात्मानं नात्मानमवसादयेत्।\nआत्मैव ह्यात्मनो बन्धुरात्मैव रिपुरात्मनः॥',
    saEn: 'Uddhared atmanatmanam natmanam avasadayet,\nAtmaiva hy atmano bandhur atmaiva ripur atmanah.',
    meaningOr: 'ନିଜ ମନ ଦ୍ୱାରା ନିଜର ଉଦ୍ଧାର କର, ନିଜକୁ କେବେ ଅବସାଦଗ୍ରସ୍ତ କର ନାହିଁ। ମନ ହିଁ ମନୁଷ୍ୟର ସର୍ବଶ୍ରେଷ୍ଠ ମିତ୍ର ଏବଂ ଅସଂଯତ ମନ ହିଁ ଶତ୍ରୁ।',
    meaningHi: 'अपने मन से स्वयं अपना उद्धार करो, स्वयं को कभी हीन मत बनाओ। मन ही आत्मा का सबसे बड़ा मित्र है और अनियंत्रित मन ही शत्रु है।',
    meaningEn: 'Elevate yourself through the power of your own mind, and never degrade yourself. The mind is the friend of the disciplined soul, and its enemy when uncontrolled.',
  },
  {
    chap: 6,
    verse: 17,
    saOr: 'ଯୁକ୍ତାହାରବିହାରସ୍ୟ ଯୁକ୍ତଚେଷ୍ଟସ୍ୟ କର୍ମସୁ।\nଯୁକ୍ତସ୍ୱପ୍ନାବବୋଧସ୍ୟ ଯୋଗୋ ଭବତି ଦୁଃଖହା॥',
    saHi: 'युक्ताहारविहारस्य युक्तचेष्टस्य कर्मसु।\nयुक्तस्वप्नावबोधस्य योगो भवति दुःखहा॥',
    saEn: 'Yuktahara-viharasya yukta-cheshtasya karmasu,\nYukta-svapnavabodhasya yogo bhavati duhkhaha.',
    meaningOr: 'ଯେଉଁ ବ୍ୟକ୍ତିର ଆହାର, ବିହାର, କର୍ମଚେଷ୍ଟା, ନିଦ୍ରା ଓ ଜାଗରଣ ସଂଯମିତ ଓ ସନ୍ତୁଳିତ, ତାଙ୍କର ଯୋଗସାଧନା ସମସ୍ତ ଦୁଃଖ ନାଶ କରେ।',
    meaningHi: 'जिसका आहार, विहार, कर्म, निद्रा और जागरण संतुलित व नियमित है, उसी का योग समस्त दुःखों का नाश करने वाला होता है।',
    meaningEn: 'For one who is balanced in eating, recreation, work, sleep, and wakefulness, Yoga becomes the destroyer of all sorrow.',
  },
  {
    chap: 6,
    verse: 35,
    saOr: 'ଅସଂଶୟଂ ମହାବାହୋ ମନୋ ଦୁର୍ନିଗ୍ରହଂ ଚଳମ୍।\nଅଭ୍ୟାସେନ ତୁ କୌନ୍ତେୟ ବୈରାଗ୍ୟେଣ ଚ ଗୃହ୍ୟତେ॥',
    saHi: 'असंशयं महाबाहो मनो दुर्निग्रहं चलम्।\nअभ्यासेन तु कौन्तेय वैराग्येण च गृह्यते॥',
    saEn: 'Asamshayam mahabaho mano durnigraham chalam,\nAbhyasena tu kaunteya vairagyena cha grihyate.',
    meaningOr: 'ହେ ମହାବାହୋ! ନିଃସନ୍ଦେହ ମନ ଅତ୍ୟନ୍ତ ଚଞ୍ଚଳ ଓ ସଂଯମ କରିବା କଠିନ; କିନ୍ତୁ ନିରନ୍ତର ଅଭ୍ୟାସ ଓ ବୈରାଗ୍ୟ ଦ୍ୱାରା ଏହାକୁ ବଶୀଭୂତ କରାଯାଇପାରେ।',
    meaningHi: 'हे महाबाहो! निस्संदेह मन अत्यंत चंचल और कठिनता से वश में होने वाला है, किंतु निरंतर अभ्यास और वैराग्य द्वारा इसे वश में किया जा सकता है।',
    meaningEn: 'Undoubtedly, O mighty-armed Arjuna, the mind is restless and hard to curb; yet through steady practice and detachment it can indeed be mastered.',
  },
  {
    chap: 7,
    verse: 7,
    saOr: 'ମତ୍ତଃ ପରତରଂ ନାନ୍ୟତ୍ କିଞ୍ଚିଦସ୍ତି ଧନଞ୍ଜୟ।\nମୟି ସର୍ବମିଦଂ ପ୍ରୋତଂ ସୂତ୍ରେ ମଣିଗଣା ଇବ॥',
    saHi: 'मत्तः परतरं नान्यत्किञ्चिदस्ति धनञ्जय।\nमयि सर्वमिदं प्रोतं सूत्रे मणिगणा इव॥',
    saEn: 'Mattah parataram nanyat kinchid asti dhananjaya,\nMayi sarvam idam protam sutre manigana iva.',
    meaningOr: 'ହେ ଧନଞ୍ଜୟ! ମୋଠାରୁ ଶ୍ରେଷ୍ଠ ଅନ୍ୟ କୌଣସି ତତ୍ତ୍ୱ ନାହିଁ। ସୂତାରେ ମଣିମାଳା ଗୁନ୍ଥା ହେବା ପରି ଏହି ସମଗ୍ର ଜଗତ ମୋଠାରେ ଓତପ୍ରୋତ ହୋଇ ରହିଛି।',
    meaningHi: 'हे धनञ्जय! मुझसे श्रेष्ठ अन्य कोई परम तत्व नहीं है। जैसे सूत में मणियाँ पिरोई रहती हैं, वैसे ही यह सारा जगत मुझमें पिरोया हुआ है।',
    meaningEn: 'There is no truth superior to Me, O Arjuna. All this universe is strung upon Me like pearls upon a thread.',
  },
  {
    chap: 8,
    verse: 7,
    saOr: 'ତସ୍ମାତ୍ ସର୍ବେଷୁ କାଳେଷୁ ମାମନୁସ୍ମର ଯୁଧ୍ୟ ଚ।\nମୟ୍ୟର୍ପିତମନୋବୁଦ୍ଧିର୍ମାମେବୈଷ୍ୟସ୍ୟସଂଶୟମ୍॥',
    saHi: 'तस्मात्सर्वेषु कालेषु मामनुस्मर युध्य च।\nमय्यर्पितमनोबुद्धिर्मामेवैष्यस्यसंशयम्॥',
    saEn: 'Tasmat sarveshu kaleshu mam anusmara yudhya cha,\nMayy arpita-manobuddhir mam evaishyasy asamshayam.',
    meaningOr: 'ତେଣୁ ସର୍ବଦା ମୋତେ ସ୍ମରଣ କର ଏବଂ ନିଜ କର୍ତ୍ତବ୍ୟ ସଂଗ୍ରାମ କର। ମୋଠାରେ ମନ-ବୁଦ୍ଧି ଅର୍ପଣ କଲେ ନିଃସନ୍ଦେହ ମୋତେ ହିଁ ଲାଭ କରିବ।',
    meaningHi: 'अतः सभी समय मेरा स्मरण करो और अपना कर्तव्य युद्ध करो। मुझमें मन और बुद्धि अर्पित करके तुम निस्संदेह मुझे ही प्राप्त करोगे।',
    meaningEn: 'Therefore, at all times remember Me and carry out your duty. With your mind and intellect dedicated to Me, you shall surely attain Me.',
  },
  {
    chap: 9,
    verse: 22,
    saOr: 'ଅନନ୍ୟାଶ୍ଚିନ୍ତୟନ୍ତୋ ମାଂ ଯେ ଜନାଃ ପର୍ଯ୍ୟୁପାସତେ।\nତେଷାଂ ନିତ୍ୟାଭିଯୁକ୍ତାନାଂ ଯୋଗକ୍ଷେମଂ ବହାମ୍ୟହମ୍॥',
    saHi: 'अनन्याश्चिन्तयन्तो मां ये जनाः पर्युपासते।\nतेषां नित्याभियुक्तानां योगक्षेमं वहाम्यहम्॥',
    saEn: 'Ananyash chintayanto mam ye janah paryupasate,\nTesham nityabhiyuktanam yogakshemam vahamy aham.',
    meaningOr: 'ଯେଉଁ ଭକ୍ତମାନେ ଅନନ୍ୟ ଭକ୍ତିରେ ମୋର ଚିନ୍ତନ ଓ ଉପାସନା କରନ୍ତି, ସେହି ନିତ୍ୟଯୁକ୍ତ ଭକ୍ତଙ୍କର ଯୋଗ ଓ କ୍ଷେମର ଭାର ମୁଁ ସ୍ୱୟଂ ବହନ କରେ।',
    meaningHi: 'जो भक्त अनन्य भाव से मेरा चिंतन व उपासना करते हैं, उन नित्ययुक्त भक्तों का योगक्षेम (आवश्यकताओं व रक्षा का भार) मैं स्वयं वहन करता हूँ।',
    meaningEn: 'To those who worship Me with undivided devotion, ever steadfast, I Myself carry what they lack and preserve what they already possess.',
  },
  {
    chap: 9,
    verse: 26,
    saOr: 'ପତ୍ରଂ ପୁଷ୍ପଂ ଫଳଂ ତୋୟଂ ଯୋ ମେ ଭକ୍ତ୍ୟା ପ୍ରୟଚ୍ଛତି।\nତଦହଂ ଭକ୍ତ୍ୟୁପହୃତମଶ୍ନାମି ପ୍ରୟତାତ୍ମନଃ॥',
    saHi: 'पत्रं पुष्पं फलं तोयं यो मे भक्त्या प्रयच्छति।\nतदहं भक्त्युपहृतमश्नामि प्रयतात्मनः॥',
    saEn: 'Patram pushpam phalam toyam yo me bhaktya prayachchhati,\nTad aham bhaktyupahritam ashnami prayatatmanah.',
    meaningOr: 'ଯେ ଶୁଦ୍ଧ ଚିତ୍ତରେ ଭକ୍ତି ସହିତ ମୋତେ ଗୋଟିଏ ପତ୍ର, ପୁଷ୍ପ, ଫଳ କିମ୍ବା ଜଳ ଅର୍ପଣ କରେ, ତାହାର ସେହି ପ୍ରେମମୟ ଉପହାରକୁ ମୁଁ ସାନନ୍ଦେ ଗ୍ରହଣ କରେ।',
    meaningHi: 'जो शुद्ध हृदय से भक्तिपूर्वक मुझे एक पत्ता, फूल, फल या जल अर्पित करता है, उस प्रेमी भक्त का उपहार मैं प्रेम से स्वीकार करता हूँ।',
    meaningEn: 'If one offers Me with love and devotion a leaf, a flower, a fruit, or even water, I joyfully accept that offering of a pure heart.',
  },
  {
    chap: 9,
    verse: 27,
    saOr: 'ଯତ୍ କରୋଷି ଯଦଶ୍ନାସି ଯଜ୍ଜୁହୋଷି ଦଦାସି ଯତ୍।\nଯତ୍ ତପସ୍ୟସି କୌନ୍ତେୟ ତତ୍ କୁରୁଷ୍ୱ ମଦର୍ପଣମ୍॥',
    saHi: 'यत्करोषि यदश्नासि यज्जुहोषि ददासि यत्।\nयत्तपस्यसि कौन्तेय तत्कुरुष्व मदर्पणम्॥',
    saEn: 'Yat karoshi yad ashnasi yaj juhoshi dadasi yat,\nYat tapasyasi kaunteya tat kurushva madarpanam.',
    meaningOr: 'ହେ କୌନ୍ତେୟ! ତୁମେ ଯାହା କର୍ମ କର, ଯାହା ଭୋଜନ କର, ଯାହା ହବନ, ଦାନ କିମ୍ବା ତପସ୍ୟା କର — ସେସବୁ ମୋ ଉଦ୍ଦେଶ୍ୟରେ ସମର୍ପଣ କର।',
    meaningHi: 'हे कौन्तेय! तुम जो भी कर्म करते हो, जो खाते हो, जो यज्ञ, दान या तपस्या करते हो — वह सब मुझे अर्पित कर दो।',
    meaningEn: 'Whatever you do, whatever you eat, whatever you offer in sacrifice, whatever you give in charity, and whatever austerity you practice — do it as an offering to Me.',
  },
  {
    chap: 10,
    verse: 8,
    saOr: 'ଅହଂ ସର୍ବସ୍ୟ ପ୍ରଭବୋ ମତ୍ତଃ ସର୍ବଂ ପ୍ରବର୍ତ୍ତତେ।\nଇତି ମତ୍ୱା ଭଜନ୍ତେ ମାଂ ବୁଧା ଭାବସମନ୍ୱିତାଃ॥',
    saHi: 'अहं सर्वस्य प्रभवो मत्तः सर्वं प्रवर्तते।\nइति मत्वा भजन्ते मां बुधा भावसमन्विताः॥',
    saEn: 'Aham sarvasya prabhavo mattah sarvam pravartate,\nIti matva bhajante mam budha bhava-samanvitah.',
    meaningOr: 'ମୁଁ ସମସ୍ତ ଆଧ୍ୟାତ୍ମିକ ଓ ଭୌତିକ ଜଗତର ଉତ୍ପତ୍ତିସ୍ଥଳ ଏବଂ ମୋଠାରୁ ସବୁକିଛି ପ୍ରବର୍ତ୍ତିତ ହୁଏ — ଏହା ଜାଣି ଜ୍ଞାନୀମାନେ ପ୍ରେମଭକ୍ତିରେ ମୋତେ ଭଜନ କରନ୍ତି।',
    meaningHi: 'मैं ही समस्त जगत का उद्गम हूँ और मुझसे ही सब कुछ प्रवृत्त होता है — ऐसा जानकर ज्ञानीजन प्रेमभाव से मेरा भजन करते हैं।',
    meaningEn: 'I am the source of all spiritual and material worlds; everything emanates from Me. Knowing this, the wise worship Me with deep heartfelt devotion.',
  },
  {
    chap: 10,
    verse: 20,
    saOr: 'ଅହମାତ୍ମା ଗୁଡ଼ାକେଶ ସର୍ବଭୂତାଶୟସ୍ଥିତଃ।\nଅହମାଦିଶ୍ଚ ମଧ୍ୟଂ ଚ ଭୂତାନାମନ୍ତ ଏବ ଚ॥',
    saHi: 'अहमात्मा गुडाकेश सर्वभूताशयस्थितः।\nअहमादिश्च मध्यं च भूतानामन्त एव च॥',
    saEn: 'Aham atma gudakesha sarvabhutashaya-sthitah,\nAham adish cha madhyam cha bhutanam anta eva cha.',
    meaningOr: 'ହେ ଗୁଡ଼ାକେଶ! ମୁଁ ସମସ୍ତ ପ୍ରାଣୀଙ୍କ ହୃଦୟରେ ବିରାଜମାନ ଆତ୍ମା। ମୁଁ ହିଁ ସମସ୍ତ ଜୀବଙ୍କର ଆଦି, ମଧ୍ୟ ଏବଂ ଅନ୍ତ।',
    meaningHi: 'हे गुडाकेश! मैं समस्त प्राणियों के हृदय में स्थित आत्मा हूँ। मैं ही सभी जीवों का आदि, मध्य और अंत हूँ।',
    meaningEn: 'I am the Self, O Gudakesha, seated in the hearts of all living beings. I am the beginning, the middle, and also the end of all beings.',
  },
  {
    chap: 11,
    verse: 55,
    saOr: 'ମତ୍କର୍ମକୃନ୍ମତ୍ପରମୋ ମଦ୍ଭକ୍ତଃ ସଙ୍ଗବର୍ଜିତଃ।\nନିର୍ବୈରଃ ସର୍ବଭୂତେଷୁ ଯଃ ସ ମାମେତି ପାଣ୍ଡବ॥',
    saHi: 'मत्कर्मकृन्मत्परमो मद्भक्तः सङ्गवर्जितः।\nनिर्वैरः सर्वभूतेषु यः स मामेति पाण्डव॥',
    saEn: 'Mat-karmakrin mat-paramo mad-bhaktah sanga-varjitah,\nNirvairah sarva-bhuteshu yah sa mam eti pandava.',
    meaningOr: 'ହେ ପାଣ୍ଡବ! ଯେ ମୋ ପାଇଁ କର୍ମ କରନ୍ତି, ମୋତେ ପରମ ଲକ୍ଷ୍ୟ ମାନନ୍ତି, ଅନାସକ୍ତ ଓ ସମସ୍ତ ପ୍ରାଣୀଙ୍କ ପ୍ରତି ନିର୍ବୈର, ସେ ମୋତେ ହିଁ ଲାଭ କରନ୍ତି।',
    meaningHi: 'हे पाण्डव! जो मेरे लिए कर्म करता है, मुझे परम लक्ष्य मानता है, अनासक्त और समस्त प्राणियों के प्रति वैररहित है, वह मुझे ही प्राप्त होता है।',
    meaningEn: 'One who acts for Me, makes Me their supreme goal, is devoted to Me, free from attachment, and without enmity toward any creature, attains Me.',
  },
  {
    chap: 12,
    verse: 13,
    saOr: 'ଅଦ୍ୱେଷ୍ଟା ସର୍ବଭୂତାନାଂ ମୈତ୍ରଃ କରୁଣ ଏବ ଚ।\nନିର୍ମମୋ ନିରହଙ୍କାରଃ ସମଦୁଃଖସୁଖଃ କ୍ଷମୀ॥',
    saHi: 'अद्वेष्टा सर्वभूतानां मैत्रः करुण एव च।\nनिर्ममो निरहङ्कारः समदुःखसुखः क्षमी॥',
    saEn: 'Adveshta sarva-bhutanam maitrah karuna eva cha,\nNirmamo nirahankarah sama-duhkha-sukhah kshami.',
    meaningOr: 'ଯେ ସମସ୍ତ ପ୍ରାଣୀଙ୍କ ପ୍ରତି ଦ୍ୱେଷଶୂନ୍ୟ, ମିତ୍ରଭାବପନ୍ନ, କରୁଣାମୟ, ମମତା ଓ ଅହଙ୍କାର ଶୂନ୍ୟ, ସୁଖ-ଦୁଃଖରେ ସମଭାବ ଓ କ୍ଷମାଶୀଳ — ସେହି ଭକ୍ତ ମୋର ଅତ୍ୟନ୍ତ ପ୍ରିୟ।',
    meaningHi: 'जो समस्त प्राणियों के प्रति द्वेषरहित, मैत्रीपूर्ण, करुणामय, ममता व अहंकार से मुक्त, सुख-दुःख में समान और क्षमाशील है — वह भक्त मुझे अत्यंत प्रिय है।',
    meaningEn: 'Free from malice toward all beings, friendly and compassionate, devoid of possessiveness and ego, balanced in joy and sorrow, and forgiving — such a devotee is dear to Me.',
  },
  {
    chap: 12,
    verse: 15,
    saOr: 'ଯସ୍ମାନ୍ନୋଦ୍ୱିଜତେ ଲୋକୋ ଲୋକାନ୍ନୋଦ୍ୱିଜତେ ଚ ଯଃ।\nହର୍ଷାମର୍ଷଭୟୋଦ୍ୱେଗୈର୍ମୁକ୍ତୋ ଯଃ ସ ଚ ମେ ପ୍ରିୟଃ॥',
    saHi: 'यस्मान्नोद्विजते लोको लोकान्नोद्विजते च यः।\nहर्षामर्षभयोद्वेगैर्मुक्तो यः स च मे प्रियः॥',
    saEn: 'Yasman nodvijate loko lokan nodvijate cha yah,\nHarshamarsha-bhayodvegair mukto yah sa cha me priyah.',
    meaningOr: 'ଯାହା ଦ୍ୱାରା କେହି ଉଦ୍ୱିଗ୍ନ ହୁଅନ୍ତି ନାହିଁ ଏବଂ ଯେ ଅନ୍ୟମାନଙ୍କ ଦ୍ୱାରା ଉଦ୍ୱିଗ୍ନ ହୁଅନ୍ତି ନାହିଁ, ହର୍ଷ, ଈର୍ଷା, ଭୟ ଓ ଉଦ୍ୱେଗରୁ ମୁକ୍ତ ସେହି ବ୍ୟକ୍ତି ମୋର ପ୍ରିୟ।',
    meaningHi: 'जिससे किसी प्राणी को कष्ट नहीं होता और जो स्वयं किसी से उद्विग्न नहीं होता, तथा हर्ष, ईर्ष्या, भय व उद्वेग से मुक्त है — वह मुझे प्रिय है।',
    meaningEn: 'One by whom the world is not agitated and who is not agitated by the world — free from elation, envy, fear, and anxiety — is deeply dear to Me.',
  },
  {
    chap: 13,
    verse: 28,
    saOr: 'ସମଂ ସର୍ବେଷୁ ଭୂତେଷୁ ତିଷ୍ଠନ୍ତଂ ପରମେଶ୍ୱରମ୍।\nବିନଶ୍ୟତ୍ସ୍ୱବିନଶ୍ୟନ୍ତଂ ଯଃ ପଶ୍ୟତି ସ ପଶ୍ୟତି॥',
    saHi: 'समं सर्वेषु भूतेषु तिष्ठन्तं परमेश्वरम्।\nविनश्यत्स्वविनश्यन्तं यः पश्यति स पश्यति॥',
    saEn: 'Samam sarveshu bhuteshu tishthantam parameshvaram,\nVinashyatsv avinashyantam yah pashyati sa pashyati.',
    meaningOr: 'ଯେ ସମସ୍ତ ନଶ୍ୱର ପ୍ରାଣୀଙ୍କ ମଧ୍ୟରେ ସମାନ ଭାବେ ବିରାଜମାନ ଅବିନାଶୀ ପରମେଶ୍ୱରଙ୍କୁ ଦର୍ଶନ କରନ୍ତି, ସେ ହିଁ ଯଥାର୍ଥରେ ସତ୍ୟ ଦେଖନ୍ତି।',
    meaningHi: 'जो समस्त नश्वर प्राणियों में समान रूप से स्थित अविनाशी परमेश्वर को देखता है, वास्तव में वही यथार्थ दर्शक है।',
    meaningEn: 'One who sees the imperishable Supreme Lord dwelling equally within all perishable beings truly sees reality.',
  },
  {
    chap: 15,
    verse: 15,
    saOr: 'ସର୍ବସ୍ୟ ଚାହଂ ହୃଦି ସନ୍ନିବିଷ୍ଟୋ ମତ୍ତଃ ସ୍ମୃତିର୍ଜ୍ଞାନମପୋହନଂ ଚ।\nବେଦୈଶ୍ଚ ସର୍ବୈରହମେବ ବେଦ୍ୟୋ ବେଦାନ୍ତକୃଦ୍ ବେଦବିଦେବ ଚାହମ୍॥',
    saHi: 'सर्वस्य चाहं हृदि सन्निविष्टो मत्तः स्मृतिर्ज्ञानमपोहनं च।\nवेदैश्च सर्वैरहमेव वेद्यो वेदान्तकृद्वेदविदेव चाहम्॥',
    saEn: 'Sarvasya chaham hridi sannivishto mattah smritir jnanam apohanam cha,\nVedaish cha sarvair aham eva vedyo vedantakrid vedavid eva chaham.',
    meaningOr: 'ମୁଁ ସମସ୍ତଙ୍କ ହୃଦୟରେ ବିରାଜମାନ। ମୋଠାରୁ ହିଁ ସ୍ମୃତି, ଜ୍ଞାନ ଓ ବିସ୍ମୃତି ଆସେ। ସମସ୍ତ ବେଦର ଜ୍ଞେୟ, ବେଦାନ୍ତର ରଚୟିତା ଓ ବେଦବେତ୍ତା ମୁଁ ହିଁ।',
    meaningHi: 'मैं सबके हृदय में स्थित हूँ; मुझसे ही स्मृति, ज्ञान और विस्मृति होती है। सभी वेदों द्वारा जानने योग्य, वेदांत का कर्ता और वेदवेत्ता मैं ही हूँ।',
    meaningEn: 'I am seated in everyone’s heart, and from Me come remembrance, knowledge, and forgetfulness. By all the Vedas I am to be known; I am the compiler of Vedanta and the knower of the Vedas.',
  },
  {
    chap: 16,
    verse: 3,
    saOr: 'ତେଜଃ କ୍ଷମା ଧୃତିଃ ଶୌଚମଦ୍ରୋହୋ ନାତିମାନିତା।\nଭବନ୍ତି ସମ୍ପଦଂ ଦୈବୀମଭିଜାତସ୍ୟ ଭାରତ॥',
    saHi: 'तेजः क्षमा धृतिः शौचमद्रोहो नातिमानिता।\nभवन्ति सम्पदां दैवीमभिजातस्य भारत॥',
    saEn: 'Tejah kshama dhritih shaucham adroho natimanita,\nBhavanti sampadam daivim abhijatasya bharata.',
    meaningOr: 'ହେ ଭାରତ! ତେଜ, କ୍ଷମା, ଧୈର୍ଯ୍ୟ, ପବିତ୍ରତା, ଅଦ୍ରୋହ ଏବଂ ନିରଭିମାନିତା — ଏସବୁ ଦୈବୀ ସମ୍ପଦଯୁକ୍ତ ଶ୍ରେଷ୍ଠ ମନୁଷ୍ୟଙ୍କ ସ୍ୱାଭାବିକ ଗୁଣ।',
    meaningHi: 'हे भारत! तेज, क्षमा, धैर्य, पवित्रता, किसी से द्वेष न करना और अभिमान का अभाव — ये दैवी संपदा वाले मनुष्य के सद्गुण हैं।',
    meaningEn: 'Vigor, forgiveness, fortitude, purity, freedom from malice, and absence of pride — these belong to one born with divine qualities, O Bharata.',
  },
  {
    chap: 17,
    verse: 15,
    saOr: 'ଅନୁଦ୍ୱେଗକରଂ ବାକ୍ୟଂ ସତ୍ୟଂ ପ୍ରିୟହିତଂ ଚ ଯତ୍।\nସ୍ୱାଧ୍ୟାୟାଭ୍ୟସନଂ ଚୈବ ବାଙ୍ମୟଂ ତପ ଉଚ୍ୟତେ॥',
    saHi: 'अनुद्वेगकरं वाक्यं सत्यं प्रियहितं च यत्।\nस्वाध्यायाभ्यसनं चैव वाङ्मयं तप उच्यते॥',
    saEn: 'Anudvegakaram vakyam satyam priya-hitam cha yat,\nSvadhyayabhyasanam chaiva vanmayam tapa uchyate.',
    meaningOr: 'କାହାକୁ ଉଦ୍ୱିଗ୍ନ ନ କରୁଥିବା ସତ୍ୟ, ପ୍ରିୟ ଓ ହିତକର ବାଣୀ ଏବଂ ନିୟମିତ ଶାସ୍ତ୍ର ସ୍ୱାଧ୍ୟାୟକୁ ହିଁ ବାଣୀର ତପସ୍ୟା କୁହାଯାଏ।',
    meaningHi: 'किसी को उद्विग्न न करने वाले सत्य, प्रिय और हितकारी वचन तथा शास्त्रों का स्वाध्याय — यही वाणी की तपस्या कहलाती है।',
    meaningEn: 'Words that cause no distress, that are truthful, pleasant, and beneficial, along with the regular study of sacred texts — this is the austerity of speech.',
  },
  {
    chap: 18,
    verse: 66,
    saOr: 'ସର୍ବଧର୍ମାନ୍ ପରିତ୍ୟଜ୍ୟ ମାମେକଂ ଶରଣଂ ବ୍ରଜ।\nଅହଂ ତ୍ୱାଂ ସର୍ବପାପେଭ୍ୟୋ ମୋକ୍ଷୟିଷ୍ୟାମି ମା ଶୁଚଃ॥',
    saHi: 'सर्वधर्मान्परित्यज्य मामेकं शरणं व्रज।\nअहं त्वां सर्वपापेभ्यो मोक्षयिष्यामि मा शुचः॥',
    saEn: 'Sarva-dharman parityajya mam ekam sharanam vraja,\nAham tvam sarva-papebhyo mokshayishyami ma shuchah.',
    meaningOr: 'ସମସ୍ତ ଆଶ୍ରୟ ଓ ସଂଶୟ ତ୍ୟାଗ କରି କେବଳ ମୋର ଶରଣ ନିଅ। ମୁଁ ତୁମକୁ ସମସ୍ତ ପାପରୁ ମୁକ୍ତ କରିଦେବି — ଶୋକ କର ନାହିଁ।',
    meaningHi: 'सब धर्मों के बंधन त्यागकर केवल मेरी शरण में आ जाओ। मैं तुम्हें समस्त पापों से मुक्त कर दूँगा — शोक मत करो।',
    meaningEn: 'Abandon all lesser varieties of reliance and surrender unto Me alone. I shall liberate you from all sins — do not grieve.',
  },
  {
    chap: 2,
    verse: 23,
    saOr: 'ନୈନଂ ଛିନ୍ଦନ୍ତି ଶସ୍ତ୍ରାଣି ନୈନଂ ଦହତି ପାବକଃ।\nନ ଚୈନଂ କ୍ଲେଦୟନ୍ତ୍ୟାପୋ ନ ଶୋଷୟତି ମାରୁତଃ॥',
    saHi: 'नैनं छिन्दन्ति शस्त्राणि नैनं दहति पावकः।\nन चैनं क्लेदयन्त्यापो न शोषयति मारुतः॥',
    saEn: 'Nainam chhindanti shastrani nainam dahati pavakah,\nNa chainam kledayanty apo na shoshayati marutah.',
    meaningOr: 'ଆତ୍ମାକୁ ଶସ୍ତ୍ର କାଟି ପାରେ ନାହିଁ, ଅଗ୍ନି ଦହନ କରିପାରେ ନାହିଁ, ଜଳ ଭିଜାଇ ପାରେ ନାହିଁ ଏବଂ ବାୟୁ ଶୁଖାଇ ପାରେ ନାହିଁ।',
    meaningHi: 'इस आत्मा को शस्त्र नहीं काट सकते, अग्नि नहीं जला सकती, जल नहीं भिगो सकता और वायु नहीं सुखा सकती।',
    meaningEn: 'Weapons cannot cleave the Self, fire cannot burn it, water cannot wet it, and wind cannot dry it.',
  },
  {
    chap: 2,
    verse: 56,
    saOr: 'ଦୁଃଖେଷ୍ବନୁଦ୍ୱିଗ୍ନମନାଃ ସୁଖେଷୁ ବିଗତସ୍ପୃହଃ।\nବୀତରାଗଭୟକ୍ରୋଧଃ ସ୍ଥିତଧୀର୍ମୁନିରୁଚ୍ୟତେ॥',
    saHi: 'दुःखेष्वनुद्विग्नमनाः सुखेषु विगतस्पृहः।\nवीतरागभयक्रोधः स्थितधीर्मुनिरुच्यते॥',
    saEn: 'Duhkheshv anudvigna-manah sukheshu vigata-sprihah,\nVita-raga-bhaya-krodhah sthita-dhir munir uchyate.',
    meaningOr: 'ଯେ ଦୁଃଖରେ ଉଦ୍ୱିଗ୍ନ ହୁଅନ୍ତି ନାହିଁ, ସୁଖରେ ଲାଳସା ରଖନ୍ତି ନାହିଁ ଏବଂ ରାଗ, ଭୟ ଓ କ୍ରୋଧରୁ ମୁକ୍ତ — ସେ ହିଁ ସ୍ଥିତପ୍ରଜ୍ଞ ମୁନି।',
    meaningHi: 'जो दुःखों में उद्विग्न नहीं होता, सुखों में आसक्ति रहित है तथा राग, भय और क्रोध से मुक्त है — वही स्थितप्रज्ञ मुनि है।',
    meaningEn: 'One whose mind remains unshaken in sorrow, free from craving in pleasure, and beyond attachment, fear, and anger is called a sage of steady wisdom.',
  },
  {
    chap: 2,
    verse: 64,
    saOr: 'ରାଗଦ୍ୱେଷବିମୁକ୍ତୈସ୍ତୁ ବିଷୟାନିନ୍ଦ୍ରିୟୈଶ୍ଚରନ୍।\nଆତ୍ମବଶ୍ୟୈର୍ବିଧେୟାତ୍ମା ପ୍ରସାଦମଧିଗଚ୍ଛତି॥',
    saHi: 'रागद्वेषविमुक्तैस्तु विषयानिन्द्रियैश्चरन्।\nआत्मवश्यैर्विधेयात्मा प्रसादमधिगच्छति॥',
    saEn: 'Raga-dvesha-vimuktais tu vishayan indriyaish charan,\nAtma-vashyair vidheyatma prasadam adhigachchhati.',
    meaningOr: 'ରାଗ ଓ ଦ୍ୱେଷରୁ ମୁକ୍ତ ସଂଯମୀ ଇନ୍ଦ୍ରିୟ ଦ୍ୱାରା ଜଗତରେ ବିଚରଣ କରୁଥିବା ବ୍ୟକ୍ତି ପରମ ମାନସିକ ପ୍ରସନ୍ନତା ଓ ଶାନ୍ତି ଲାଭ କରନ୍ତି।',
    meaningHi: 'राग और द्वेष से मुक्त वशीभूत इंद्रियों द्वारा विषयों में विचरण करता हुआ संयमी साधक परम शांति व प्रसन्नता को प्राप्त करता है।',
    meaningEn: 'Moving through the world with disciplined senses free from attraction and aversion, the self-mastered person attains serene inner peace.',
  },
  {
    chap: 2,
    verse: 71,
    saOr: 'ବିହାୟ କାମନ୍ ଯଃ ସର୍ବାନ୍ ପୁମାଂଶ୍ଚରତି ନିଃସ୍ପୃହଃ।\nନିର୍ମମୋ ନିରହଙ୍କାରଃ ସ ଶାନ୍ତିମଧିଗଚ୍ଛତି॥',
    saHi: 'विहाय कामान्यः सर्वान्पुमांश्चरति निःस्पृहः।\nनिर्ममो निरहङ्कारः स शान्तिमधिगच्छति॥',
    saEn: 'Vihaya kaman yah sarvan pumansh charati nihsprihah,\nNirmamo nirahankarah sa shantim adhigachchhati.',
    meaningOr: 'ଯେ ସମସ୍ତ କାମନା ତ୍ୟାଗ କରି ମମତା ଓ ଅହଙ୍କାର ଶୂନ୍ୟ ହୋଇ ନିଷ୍କାମ ଭାବରେ ବିଚରଣ କରନ୍ତି, ସେ ପରମ ଶାନ୍ତି ପ୍ରାପ୍ତ କରନ୍ତି।',
    meaningHi: 'जो मनुष्य सभी कामनाओं का त्याग कर ममत्व व अहंकार से रहित होकर विचरण करता है, वही परम शांति को प्राप्त करता है।',
    meaningEn: 'Giving up all selfish desires and walking free from possessiveness and ego, one attains lasting peace.',
  },
  {
    chap: 3,
    verse: 8,
    saOr: 'ନିୟତଂ କୁରୁ କର୍ମ ତ୍ୱଂ କର୍ମ ଜ୍ୟାୟୋ ହ୍ୟକର୍ମଣଃ।\nଶରୀରଯାତ୍ରାପି ଚ ତେ ନ ପ୍ରସିଧ୍ୟେଦକର୍ମଣଃ॥',
    saHi: 'नियतं कुरु कर्म त्वं कर्म ज्यायो ह्यकर्मणः।\nशरीरयात्रापि च ते न प्रसिद्ध्येदकर्मणः॥',
    saEn: 'Niyatam kuru karma tvam karma jyayo hy akarmanah,\nSharira-yatrapi cha te na prasiddhyed akarmanah.',
    meaningOr: 'ନିଜ କର୍ତ୍ତବ୍ୟ କର୍ମ ନିୟମିତ କର, କାରଣ ଅକର୍ମଠାରୁ କର୍ମ ଶ୍ରେଷ୍ଠ। କର୍ମ ନ କଲେ ତୁମର ଶରୀର ନିର୍ବାହ ମଧ୍ୟ ସମ୍ଭବ ହେବ ନାହିଁ।',
    meaningHi: 'तुम अपना नियत कर्तव्य कर्म करो, क्योंकि अकर्मण्यता से कर्म श्रेष्ठ है; कर्म के बिना शरीर निर्वाह भी सिद्ध नहीं हो सकता।',
    meaningEn: 'Perform your prescribed duty, for action is far superior to inaction; even the maintenance of the body is impossible without right action.',
  },
  {
    chap: 3,
    verse: 27,
    saOr: 'ପ୍ରକୃତେଃ କ୍ରିୟମାଣାନି ଗୁଣୈଃ କର୍ମାଣି ସର୍ବଶଃ।\nଅହଙ୍କାରବିମୂଢ଼ାତ୍ମା କର୍ତ୍ତାହମିତି ମନ୍ୟତେ॥',
    saHi: 'प्रकृतेः क्रियमाणानि गुणैः कर्माणि सर्वशः।\nअहङ्कारविमूढात्मा कर्ताहमिति मन्यते॥',
    saEn: 'Prakriteh kriyamanani gunaih karmani sarvashah,\nAhankara-vimudhatma kartaham iti manyate.',
    meaningOr: 'ସମସ୍ତ କର୍ମ ପ୍ରକୃତିର ଗୁଣ ଦ୍ୱାରା ସମ୍ପାଦିତ ହୁଏ, କିନ୍ତୁ ଅହଙ୍କାରରେ ମୋହିତ ବ୍ୟକ୍ତି ଭାବେ ଯେ ମୁଁ ହିଁ ସବୁର କର୍ତ୍ତା।',
    meaningHi: 'समस्त कर्म प्रकृति के गुणों द्वारा किए जाते हैं, फिर भी अहंकार से मोहित मनुष्य स्वयं को ही कर्ता मान बैठता है।',
    meaningEn: 'All actions are performed by the qualities of Nature, yet one deluded by ego falsely thinks, “I am the sole doer.”',
  },
  {
    chap: 4,
    verse: 11,
    saOr: 'ଯେ ଯଥା ମାଂ ପ୍ରପଦ୍ୟନ୍ତେ ତାଂସ୍ତଥୈବ ଭଜାମ୍ୟହମ୍।\nମମ ବର୍ତ୍ମାନୁବର୍ତ୍ତନ୍ତେ ମନୁଷ୍ୟାଃ ପାର୍ଥ ସର୍ବଶଃ॥',
    saHi: 'ये यथा मां प्रपद्यन्ते तांस्तथैव भजाम्यहम्।\nमम वर्त्मानुवर्तन्ते मनुष्याः पार्थ सर्वशः॥',
    saEn: 'Ye yatha mam prapadyante tans tathaiva bhajamy aham,\nMama vartmanuvartante manushyah partha sarvashah.',
    meaningOr: 'ହେ ପାର୍ଥ! ଭକ୍ତ ଯେଉଁ ଭାବରେ ମୋର ଶରଣ ନିଅନ୍ତି, ମୁଁ ତାଙ୍କୁ ସେହି ଭାବରେ କୃପା କରେ। ସମସ୍ତ ମନୁଷ୍ୟ ମୋ ପଥର ଅନୁସରଣ କରନ୍ତି।',
    meaningHi: 'हे पार्थ! जो भक्त जिस भाव से मेरी शरण लेते हैं, मैं उन्हें उसी रूप में अनुग्रह प्रदान करता हूँ; सब मनुष्य मेरे ही मार्ग पर चलते हैं।',
    meaningEn: 'In whatever way people approach Me, I reciprocate accordingly; all paths everywhere lead ultimately unto Me, O Partha.',
  },
  {
    chap: 4,
    verse: 34,
    saOr: 'ତଦ୍ୱିଦ୍ଧି ପ୍ରଣିପାତେନ ପରିପ୍ରଶ୍ନେନ ସେବୟା।\nଉପଦେକ୍ଷ୍ୟନ୍ତି ତେ ଜ୍ଞାନଂ ଜ୍ଞାନିନସ୍ତତ୍ତ୍ୱଦର୍ଶିନଃ॥',
    saHi: 'तद्विद्धि प्रणिपातेन परिप्रश्नेन सेवया।\nउपदेक्ष्यन्ति ते ज्ञानं ज्ञानिनस्तत्त्वदर्शिनः॥',
    saEn: 'Tad viddhi pranipatena pariprashnena sevaya,\nUpadekshyanti te jnanam jnaninas tattva-darshinah.',
    meaningOr: 'ବିନମ୍ର ପ୍ରଣାମ, ଶୁଦ୍ଧ ଜିଜ୍ଞାସା ଏବଂ ସେବା ଦ୍ୱାରା ତତ୍ତ୍ୱଜ୍ଞାନ ଲାଭ କର — ତତ୍ତ୍ୱଦର୍ଶୀ ଜ୍ଞାନୀ ଗୁରୁମାନେ ତୁମକୁ ସେହି ଜ୍ଞାନ ଉପଦେଶ ଦେବେ।',
    meaningHi: 'विनम्र प्रणाम, निश्छल जिज्ञासा और सेवा द्वारा उस तत्वज्ञान को जानो — तत्वदर्शी ज्ञानी तुम्हें उस सत्य का उपदेश देंगे।',
    meaningEn: 'Learn the truth through humility, sincere inquiry, and selfless service; the wise seers of truth will impart that realization to you.',
  },
  {
    chap: 5,
    verse: 21,
    saOr: 'ବାହ୍ୟସ୍ପର୍ଶେଷ୍ୱସକ୍ତାତ୍ମା ବିନ୍ଦତ୍ୟାତ୍ମନି ଯତ୍ସୁଖମ୍।\nସ ବ୍ରହ୍ମଯୋଗଯୁକ୍ତାତ୍ମା ସୁଖମକ୍ଷୟମଶ୍ନୁତେ॥',
    saHi: 'बाह्यस्पर्शेष्वसक्तात्मा विन्दत्यात्मनि यत्सुखम्।\nस ब्रह्मयोगयुक्तात्मा सुखमक्षयमश्नुते॥',
    saEn: 'Bahya-sparsheshv asaktatma vindaty atmani yat sukham,\nSa brahma-yoga-yuktatma sukham akshayam ashnute.',
    meaningOr: 'ବାହ୍ୟ ବିଷୟ-ଭୋଗରେ ଅନାସକ୍ତ ସାଧକ ନିଜ ଅନ୍ତରାତ୍ମାରେ ଯେଉଁ ଆନନ୍ଦ ପାଆନ୍ତି, ବ୍ରହ୍ମଯୋଗରେ ଯୁକ୍ତ ହୋଇ ସେହି ଅକ୍ଷୟ ସୁଖ ଅନୁଭବ କରନ୍ତି।',
    meaningHi: 'बाह्य विषयों में अनासक्त साधक अपने अंतरात्मा में स्थित आनंद को पाता है और ब्रह्मयोग में स्थित होकर अक्षय सुख का अनुभव करता है।',
    meaningEn: 'Unattached to fleeting external contacts, one who discovers joy within the Self and stays united with the Infinite enjoys imperishable bliss.',
  },
  {
    chap: 6,
    verse: 6,
    saOr: 'ବନ୍ଧୁରାତ୍ମାତ୍ମନସ୍ତସ୍ୟ ଯେନାତ୍ମୈବାତ୍ମନା ଜିତଃ।\nଅନାତ୍ମନସ୍ତୁ ଶତ୍ରୁତ୍ୱେ ବର୍ତ୍ତେତାତ୍ମୈବ ଶତ୍ରୁବତ୍॥',
    saHi: 'बन्धुरात्मात्मनस्तस्य येनात्मैवात्मना जितः।\nअनात्मनस्तु शत्रुत्वे वर्तेतात्मैव शत्रुवत्॥',
    saEn: 'Bandhur atmatmanas tasya yenatmaivatmana jitah,\nAnatmanas tu shatrutve vartetatmaiva shatruvat.',
    meaningOr: 'ଯେ ନିଜ ମନକୁ ଜୟ କରିଛନ୍ତି ତାଙ୍କ ପାଇଁ ମନ ପରମ ବନ୍ଧୁ ଅଟେ, କିନ୍ତୁ ଅସଂଯମୀ ମନ ନିଜର ହିଁ ଶତ୍ରୁ ଭଳି ଆଚରଣ କରେ।',
    meaningHi: 'जिसने अपने मन को जीत लिया है उसका मन ही उसका परम मित्र है, किंतु असंयमी व्यक्ति का मन स्वयं उसके शत्रु समान कार्य करता है।',
    meaningEn: 'For one who has conquered the mind, the mind is the best of friends; for one who has not mastered it, the mind acts like an enemy.',
  },
  {
    chap: 6,
    verse: 26,
    saOr: 'ଯତୋ ଯତୋ ନିଶ୍ଚରତି ମନଶ୍ଚଞ୍ଚଳମସ୍ଥିରମ୍।\nତତସ୍ତତୋ ନିୟମ୍ୟୈତଦାତ୍ମନ୍ୟେବ ବଶଂ ନୟେତ୍॥',
    saHi: 'यतो यतो निश्चरति मनश्चञ्चलमस्थिरम्।\nततस्ततो नियम्यैतदात्मन्येव वशं नयेत्॥',
    saEn: 'Yato yato nishcharati manash chanchalam asthiram,\nTatas tato niyamyaitad atmany eva vasham nayet.',
    meaningOr: 'ଚଞ୍ଚଳ ଓ ଅସ୍ଥିର ମନ ଯେଉଁ ଯେଉଁ ବିଷୟ ଆଡ଼କୁ ଧାଇଁଯାଏ, ସେଠାରୁ ଧୈର୍ଯ୍ୟ ସହକାରେ ଫେରାଇ ଆଣି ଅନ୍ତରାତ୍ମାରେ ସ୍ଥିର କରିବା ଉଚିତ୍।',
    meaningHi: 'यह चंचल और अस्थिर मन जहाँ-जहाँ भटके, वहाँ-वहाँ से उसे संयमपूर्वक लौटाकर बारंबार अपने अंतरात्मा में ही स्थिर करना चाहिए।',
    meaningEn: 'Wherever the restless and unsteady mind wanders away, gently restrain it from there and bring it back under the calm mastery of the Self.',
  },
  {
    chap: 7,
    verse: 19,
    saOr: 'ବହୂନାଂ ଜନ୍ମନାମନ୍ତେ ଜ୍ଞାନବାନ୍ ମାଂ ପ୍ରପଦ୍ୟତେ।\nବାସୁଦେବଃ ସର୍ବମିତି ସ ମହାତ୍ମା ସୁଦୁର୍ଲଭଃ॥',
    saHi: 'बहूनां जन्मनामन्ते ज्ञानवान्मां प्रपद्यते।\nवासुदेवः सर्वमिति स महात्मा सुदुर्लभः॥',
    saEn: 'Bahunam janmanam ante jnanavan mam prapadyate,\nVasudevah sarvam iti sa mahatma sudurlabhah.',
    meaningOr: 'ଅନେକ ଜନ୍ମର ସାଧନା ପରେ ଜ୍ଞାନୀ ବ୍ୟକ୍ତି “ସବୁକିଛି ବାସୁଦେବମୟ” ବୋଲି ଅନୁଭବ କରି ମୋ ଶରଣ ନିଅନ୍ତି — ଏପରି ମହାତ୍ମା ଅତ୍ୟନ୍ତ ଦୁର୍ଲଭ।',
    meaningHi: 'अनेक जन्मों की साधना के अंत में ज्ञानी पुरुष “सब कुछ वासुदेव ही हैं” यह जानकर मेरी शरण लेता है — ऐसा महात्मा अत्यंत दुर्लभ है।',
    meaningEn: 'After many lifetimes of growth, the wise soul surrenders unto Me realizing that Vasudeva is all that exists; such a great soul is truly rare.',
  },
  {
    chap: 8,
    verse: 5,
    saOr: 'ଅନ୍ତକାଳେ ଚ ମାମେବ ସ୍ମରନ୍ ମୁକ୍ତ୍ୱା କଳେବରମ୍।\nଯଃ ପ୍ରୟାତି ସ ମଦ୍ଭାବଂ ଯାତି ନାସ୍ତ୍ୟତ୍ର ସଂଶୟଃ॥',
    saHi: 'अन्तकाले च मामेव स्मरन्मुक्त्वा कलेवरम्।\nयः प्रयाति स मद्भावं याति नास्त्यत्र संशयः॥',
    saEn: 'Anta-kale cha mam eva smaran muktva kalevaram,\nYah prayati sa mad-bhavam yati nasty atra samshayah.',
    meaningOr: 'ଯେ ଜୀବନର ଅନ୍ତକାଳରେ କେବଳ ପରମେଶ୍ୱରଙ୍କୁ ସ୍ମରଣ କରି ଶରୀର ତ୍ୟାଗ କରନ୍ତି, ସେ ନିଃସନ୍ଦେହରେ ଭଗବତ୍-ସ୍ୱରୂପ ପ୍ରାପ୍ତ ହୁଅନ୍ତି।',
    meaningHi: 'जो जीवन के अंतकाल में भी केवल मेरा स्मरण करते हुए शरीर त्यागता है, वह निस्संदेह मेरे परम स्वरूप को प्राप्त होता है।',
    meaningEn: 'Whoever departs the body remembering Me alone with steady devotion assuredly attains My supreme state — of this there is no doubt.',
  },
  {
    chap: 9,
    verse: 29,
    saOr: 'ସମୋଽହଂ ସର୍ବଭୂତେଷୁ ନ ମେ ଦ୍ୱେଷ୍ୟୋଽସ୍ତି ନ ପ୍ରିୟଃ।\nଯେ ଭଜନ୍ତି ତୁ ମାଂ ଭକ୍ତ୍ୟା ମୟି ତେ ତେଷୁ ଚାପ୍ୟହମ୍॥',
    saHi: 'समोऽहं सर्वभूतेषु न मे द्वेष्योऽस्ति न प्रियः।\nये भजन्ति तु मां भक्त्या मयि ते तेषु चाप्यहम्॥',
    saEn: 'Samo ham sarva-bhuteshu na me dveshyo sti na priyah,\nYe bhajanti tu mam bhaktya mayi te teshu chapy aham.',
    meaningOr: 'ମୁଁ ସମସ୍ତ ପ୍ରାଣୀଙ୍କ ପ୍ରତି ସମାନ — ମୋର କେହି ଦ୍ୱେଷୀ କିମ୍ବା ପକ୍ଷପାତୀ ନାହାନ୍ତି। କିନ୍ତୁ ଯେ ଭକ୍ତିରେ ମୋତେ ଭଜନ୍ତି, ସେ ମୋ ଠାରେ ଓ ମୁଁ ତାଙ୍କ ଠାରେ ରହେ।',
    meaningHi: 'मैं समस्त प्राणियों में समभाव से स्थित हूँ, न मेरा कोई द्वेषी है न पक्षपाती; पर जो प्रेमभक्ति से मुझे भजते हैं वे मुझमें और मैं उनमें निवास करता हूँ।',
    meaningEn: 'I am equal toward all beings; none is hated or favored by Me. Yet those who worship Me with devotion dwell in Me, and I dwell in them.',
  },
  {
    chap: 9,
    verse: 34,
    saOr: 'ମନ୍ମନା ଭବ ମଦ୍ଭକ୍ତୋ ମଦ୍ୟାଜୀ ମାଂ ନମସ୍କୁରୁ।\nମାମେବୈଷ୍ୟସି ଯୁକ୍ତ୍ୱୈବମାତ୍ମାନଂ ମତ୍ପରାୟଣଃ॥',
    saHi: 'मन्मना भव मद्भक्तो मद्याजी मां नमस्कुरु।\nमामेवैष्यसि युक्त्वैवमात्मानं मत्परायणः॥',
    saEn: 'Man-mana bhava mad-bhakto mad-yaji mam namaskuru,\nMam evaishyasi yuktvaivam atmanam mat-parayanah.',
    meaningOr: 'ମୋ ଠାରେ ମନ ଲଗାଅ, ମୋର ଭକ୍ତ ହୁଅ, ମୋର ଉପାସନା ଓ ପ୍ରଣାମ କର — ଏହିପରି ପରମ ସମର୍ପଣ ଦ୍ୱାରା ତୁମେ ନିଶ୍ଚୟ ମୋତେ ପ୍ରାପ୍ତ କରିବ।',
    meaningHi: 'मुझमें मन लगाओ, मेरे भक्त बनो, मेरी उपासना और नमस्कार करो; इस प्रकार पूर्ण समर्पित होकर तुम निश्चय ही मुझे प्राप्त करोगे।',
    meaningEn: 'Fix your mind on Me, be devoted to Me, offer your actions to Me, and bow unto Me; thus harmonized and dedicated, you shall assuredly come to Me.',
  },
  {
    chap: 12,
    verse: 12,
    saOr: 'ଶ୍ରେୟୋ ହି ଜ୍ଞାନମଭ୍ୟାସାତ୍ ଜ୍ଞାନାଦ୍ ଧ୍ୟାନଂ ବିଶିଷ୍ୟତେ।\nଧ୍ୟାନାତ୍ କର୍ମଫଳତ୍ୟାଗସ୍ତ୍ୟାଗାଚ୍ଛାନ୍ତିରନନ୍ତରମ୍॥',
    saHi: 'श्रेयो हि ज्ञानमभ्यासाज्ज्ञानाद्ध्यानं विशिष्यते।\nध्यानात्कर्मफलत्यागस्त्यागाच्छान्तिरनन्तरम्॥',
    saEn: 'Shreyo hi jnanam abhyasaj jnanad dhyanam vishishyate,\nDhyanat karma-phala-tyagas tyagach chhantir anantaram.',
    meaningOr: 'ଅଭ୍ୟାସଠାରୁ ଜ୍ଞାନ ଶ୍ରେଷ୍ଠ, ଜ୍ଞାନଠାରୁ ଧ୍ୟାନ ଶ୍ରେଷ୍ଠ ଏବଂ ଧ୍ୟାନଠାରୁ କର୍ମଫଳର ତ୍ୟାଗ ଶ୍ରେଷ୍ଠ — କାରଣ ତ୍ୟାଗରୁ ତୁରନ୍ତ ପରମ ଶାନ୍ତି ମିଳେ।',
    meaningHi: 'अभ्यास से ज्ञान श्रेष्ठ है, ज्ञान से ध्यान श्रेष्ठ है और ध्यान से भी कर्मफल का त्याग श्रेष्ठ है, क्योंकि त्याग से तुरंत परम शांति मिलती है।',
    meaningEn: 'Better than mechanical practice is wisdom; better than wisdom is meditation; and higher still is renouncing attachment to fruits of action — from which peace immediately follows.',
  },
  {
    chap: 15,
    verse: 7,
    saOr: 'ମମୈବାଂଶୋ ଜୀବଲୋକେ ଜୀବଭୂତଃ ସନାତନଃ।\nମନଃଷଷ୍ଠାନୀନ୍ଦ୍ରିୟାଣି ପ୍ରକୃତିସ୍ଥାନି କର୍ଷତି॥',
    saHi: 'ममैवांशो जीवलोके जीवभूतः सनातनः।\nमनःषष्ठानीन्द्रियाणि प्रकृतिस्थानि कर्षति॥',
    saEn: 'Mamaivamsho jiva-loke jiva-bhutah sanatanah,\nManah-shashthanindriyani prakriti-sthani karshati.',
    meaningOr: 'ଏହି ସଂସାରରେ ପ୍ରତ୍ୟେକ ଜୀବାତ୍ମା ମୋର ହିଁ ସନାତନ ଅଂଶ — ସେ ପ୍ରକୃତିରେ ଥିବା ମନ ଓ ପାଞ୍ଚ ଇନ୍ଦ୍ରିୟକୁ ଆକର୍ଷଣ କରି ଅନୁଭବ କରେ।',
    meaningHi: 'इस संसार में प्रत्येक जीवात्मा मेरा ही सनातन अंश है, जो प्रकृति में स्थित मन सहित पाँचों इंद्रियों को आकर्षित करता है।',
    meaningEn: 'Every living soul in this world is an eternal spark of My own divine being, drawing to itself the mind and the five senses rooted in Nature.',
  },
  {
    chap: 18,
    verse: 78,
    saOr: 'ଯତ୍ର ଯୋଗେଶ୍ୱରଃ କୃଷ୍ଣୋ ଯତ୍ର ପାର୍ଥୋ ଧନୁର୍ଧରଃ।\nତତ୍ର ଶ୍ରୀର୍ବିଜୟୋ ଭୂତିର୍ଧ୍ରୁବା ନୀତିର୍ମତିର୍ମମ॥',
    saHi: 'यत्र योगेश्वरः कृष्णो यत्र पार्थो धनुर्धरः।\nतत्र श्रीर्विजयो भूतिर्ध्रुवा नीतिर्मतिर्मम॥',
    saEn: 'Yatra yogeshvarah krishno yatra partho dhanur-dharah,\nTatra shrir vijayo bhutir dhruva nitir matir mama.',
    meaningOr: 'ଯେଉଁଠାରେ ଯୋଗେଶ୍ୱର ଶ୍ରୀକୃଷ୍ଣ ଏବଂ ଧନୁର୍ଧର ଅର୍ଜୁନ (ଧର୍ମ ଓ ପ୍ରୟାସ) ଥାଆନ୍ତି, ସେଠାରେ ଶ୍ରୀ, ବିଜୟ, ସମୃଦ୍ଧି ଓ ଅଚଳ ନୀତି ନିଶ୍ଚିତ ରହେ।',
    meaningHi: 'जहाँ योगेश्वर श्रीकृष्ण और धनुर्धर अर्जुन (दिव्य मार्गदर्शन एवं कर्तव्यनिष्ठा) हैं, वहाँ श्री, विजय, ऐश्वर्य और अचल नीति निश्चित रूप से रहती है।',
    meaningEn: 'Wherever Krishna, the Lord of Yoga, and Arjuna, the dedicated archer, stand together, there assuredly abide fortune, victory, prosperity, and steadfast righteousness.',
  },
];

/**
 * Deterministically returns a complete Bhagavad Gita Shloka for any calendar date (1950–2100+).
 * Changes cleanly every single calendar day.
 */
export function getDailyGitaShloka(dateInput?: Date | string): DailyGitaShloka {
  let year: number;
  let month: number; // 1..12
  let day: number;   // 1..31

  if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
    const [y, m, d] = dateInput.split('-').map(Number);
    year = y;
    month = m;
    day = d;
  } else {
    const dObj = dateInput instanceof Date ? dateInput : new Date();
    const ist = getIstCivilDateParts(dObj);
    year = ist.year;
    month = ist.month + 1;
    day = ist.day;
  }

  // Absolute civil day number — rotates seamlessly across month, leap-year, and century boundaries
  const absDay = Math.floor(Date.UTC(year, month - 1, day) / 86400000);
  const len = DAILY_GITA_SHLOKAS.length;
  const idx = ((absDay % len) + len) % len;
  return DAILY_GITA_SHLOKAS[idx];
}

/**
 * Returns a guaranteed-distinct secondary Bhagavad Gita Shloka (half-cycle offset from the primary Hero verse)
 * so the lower Swadhyaya card never duplicates the exact same verse shown in the Hero card on the same date.
 */
export function getSecondaryDailyGitaShloka(dateInput?: Date | string): DailyGitaShloka {
  let year: number;
  let month: number;
  let day: number;

  if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
    const [y, m, d] = dateInput.split('-').map(Number);
    year = y;
    month = m;
    day = d;
  } else {
    const dObj = dateInput instanceof Date ? dateInput : new Date();
    const ist = getIstCivilDateParts(dObj);
    year = ist.year;
    month = ist.month + 1;
    day = ist.day;
  }

  const absDay = Math.floor(Date.UTC(year, month - 1, day) / 86400000);
  const len = DAILY_GITA_SHLOKAS.length;
  const offset = Math.max(1, Math.floor(len / 2));
  const idx = (((absDay + offset) % len) + len) % len;
  return DAILY_GITA_SHLOKAS[idx];
}

export function formatGitaReference(
  shloka: DailyGitaShloka,
  language: 'or' | 'hi' | 'en',
  formatNumber: (n: number | string) => string = (n) => String(n)
): string {
  if (language === 'or') {
    return `ଶ୍ରୀମଦ୍ଭଗବଦ୍ଗୀତା ${formatNumber(shloka.chap)}.${formatNumber(shloka.verse)}`;
  }
  if (language === 'hi') {
    return `श्रीमद्भगवद्गीता ${formatNumber(shloka.chap)}.${formatNumber(shloka.verse)}`;
  }
  return `Bhagavad Gita ${shloka.chap}.${shloka.verse}`;
}
