/**
 * Names of district headquarters towns whose own name is not the district's name, in three languages.
 *
 * Without them a town was shown under its district's name (Bhuj as "Kutch", Ongole as "Prakasam"), because the
 * district lists carry the town as an alias. Only towns whose Hindi and Odia spelling is in common use are here;
 * a town that is not listed is shown in English letters. Line: English|Hindi|Odia|other spellings in the town data.
 */
const TOWN_LABEL_LINES = `
Anakapalli|अनकापल्ली|ଅନକାପଲ୍ଲୀ|Anakapalle
Rayachoti|रायचोटी|ରାୟଚୋଟି|
Amalapuram|अमलापुरम|ଅମଲାପୁରମ|
Rajamahendravaram|राजमहेंद्रवरम|ରାଜମହେନ୍ଦ୍ରବରମ|Rajahmundry
Machilipatnam|मछलीपट्टनम|ମଛଲିପଟ୍ଟନମ|
Narasaraopet|नरसरावपेट|ନରସରାଓପେଟ|
Parvathipuram|पार्वतीपुरम|ପାର୍ବତୀପୁରମ|Parvatipuram
Ongole|ओंगोल|ଓଙ୍ଗୋଲ|
Puttaparthi|पुट्टपर्थी|ପୁଟ୍ଟପର୍ଥୀ|
Bhimavaram|भीमावरम|ଭୀମାବରମ|
Paderu|पाडेरु|ପାଡେରୁ|
Haflong|हाफलोंग|ହାଫଲଂ|
Karimganj|करीमगंज|କରିମଗଞ୍ଜ|
Diphu|दीफू|ଡିଫୁ|
Biswanath Chariali|विश्वनाथ चारिआली|ବିଶ୍ୱନାଥ ଚାରିଆଲି|
Ara|आरा|ଆରା|Arrah
Motihari|मोतिहारी|ମୋତିହାରୀ|Mothihari
Jehanabad|जहानाबाद|ଜହାନାବାଦ|Jahanabad
Bhabua|भभुआ|ଭଭୁଆ|Bhabhua
Bihar Sharif|बिहार शरीफ|ବିହାର ଶରିଫ|Biharsharif
Sasaram|सासाराम|ସାସାରାମ|
Chhapra|छपरा|ଛପରା|Chapra
Hajipur|हाजीपुर|ହାଜିପୁର|
Bettiah|बेतिया|ବେତିଆ|
Janjgir|जांजगीर|ଜାଞ୍ଜଗିର|
Jashpur Nagar|जशपुर नगर|ଜଶପୁର ନଗର|Jashpurnagar
Kawardha|कवर्धा|କବର୍ଧା|
Khairagarh|खैरागढ़|ଖଇରାଗଡ଼|
Baikunthpur|बैकुंठपुर|ବୈକୁଣ୍ଠପୁର|
Manendragarh|मनेंद्रगढ़|ମନେନ୍ଦ୍ରଗଡ଼|
Rajnandgaon|राजनांदगांव|ରାଜନାନ୍ଦଗାଓଁ|Raj-Nandgaon
Sarangarh|सारंगढ़|ସାରଙ୍ଗଡ଼|
Ambikapur|अंबिकापुर|ଅମ୍ବିକାପୁର|
Silvassa|सिलवासा|ସିଲଭାସା|
Margao|मडगांव|ମଡଗାଓଁ|Madgaon
Modasa|मोडासा|ମୋଡାସା|
Palanpur|पालनपुर|ପାଲନପୁର|
Ahwa|आहवा|ଆହୱା|
Khambhalia|खंभालिया|ଖମ୍ଭାଲିଆ|Khambhaliya
Veraval|वेरावल|ଭେରାଭଲ|
Nadiad|नडियाद|ନଡିଆଦ|
Bhuj|भुज|ଭୁଜ|
Lunawada|लुणावाड़ा|ଲୁନାୱାଡା|Lunavada
Rajpipla|राजपीपला|ରାଜପିପଲା|
Godhra|गोधरा|ଗୋଧରା|
Himatnagar|हिम्मतनगर|ହିମ୍ମତନଗର|
Vyara|व्यारा|ଭ୍ୟାରା|
Narnaul|नारनौल|ନାରନୌଲ|
Dharamshala|धर्मशाला|ଧର୍ମଶାଳା|Dharamsala
Reckong Peo|रिकांग पिओ|ରିକାଙ୍ଗ ପିଓ|
Keylong|केलांग|କେଲଙ୍ଗ|Kyelang
Nahan|नाहन|ନାହନ|
Baramulla|बारामूला|ବାରାମୁଲା|Baramula
Rajouri|राजौरी|ରାଜୌରୀ|Rajaori
Medininagar|मेदिनीनगर|ମେଦିନୀନଗର|Daltonganj
Seraikela|सरायकेला|ସରାଇକେଲା|Saraikela
Chaibasa|चाईबासा|ଚାଇବାସା|
Devanahalli|देवनहल्ली|ଦେବନହଲ୍ଲୀ|
Madikeri|मडिकेरी|ମଡିକେରୀ|
Karwar|कारवार|କାରୱାର|
Hosapete|होसपेटे|ହୋସପେଟେ|Hospet
Kakkanad|काक्कनाड|କାକ୍କନାଡ|
Kalpetta|कल्पेट्टा|କଲପେଟ୍ଟା|Kalpatta
Kavaratti|कवरत्ती|କାଭାରତୀ|
Waidhan|वैढ़न|ବୈଢ଼ନ|
Alibag|अलीबाग|ଅଲିବାଗ|
Oros|ओरोस|ଓରୋସ|
Williamnagar|विलियमनगर|ୱିଲିୟମନଗର|
Jowai|जोवाई|ଜୋୱାଇ|
Nongpoh|नोंगपोह|ନୋଙ୍ଗପୋହ|
Baripada|बारीपदा|ବାରିପଦା|
Sonepur|सोनपुर|ସୋନପୁର|
Sirhind|सरहिंद|ସରହିନ୍ଦ|
Nawanshahr|नवांशहर|ନବାଂଶହର|
Muktsar|मुक्तसर|ମୁକ୍ତସର|
Didwana|डीडवाना|ଡିଡୱାନା|
Kuchaman|कुचामन|କୁଚାମନ|
Kotputli|कोटपूतली|କୋଟପୁତଲୀ|
Nagercoil|नागरकोइल|ନାଗରକୋଇଲ|
Ooty|ऊटी|ଊଟି|Udhagamandalam
Kothagudem|कोठागुडेम|କୋଠାଗୁଡେମ|Kottagudem
Bhupalpally|भूपालपल्ली|ଭୂପାଲପଲ୍ଲୀ|
Gadwal|गदवाल|ଗଦୱାଲ|
Asifabad|आसिफाबाद|ଆସିଫାବାଦ|
Malkajgiri|मल्काजगिरी|ମଲକାଜଗିରି|
Medchal|मेडचल|ମେଡଚଲ|
Sircilla|सिरसिल्ला|ସିରସିଲ୍ଲା|Sirsilla
Shamshabad|शमशाबाद|ଶମଶାବାଦ|
Bhongir|भुवनगिरी|ଭୁବନଗିରି|
Ambassa|अंबासा|ଆମ୍ବାସା|Ambasa
Dharmanagar|धर्मनगर|ଧର୍ମନଗର|
Belonia|बेलोनिया|ବେଲୋନିଆ|
Kailashahar|कैलाशहर|କୈଲାସହର|
Akbarpur|अकबरपुर|ଅକବରପୁର|
Gauriganj|गौरीगंज|ଗୌରୀଗଞ୍ଜ|
Gyanpur|ज्ञानपुर|ଜ୍ଞାନପୁର|
Karwi|कर्वी|କର୍ବୀ|
Noida|नोएडा|ନୋଏଡା|
Greater Noida|ग्रेटर नोएडा|ଗ୍ରେଟର ନୋଏଡା|
Orai|उरई|ଉରଇ|
Manjhanpur|मंझनपुर|ମଞ୍ଝନପୁର|
Padrauna|पडरौना|ପଡରୌନା|
Bahjoi|बहजोई|ବହଜୋଇ|
Khalilabad|खलीलाबाद|ଖଲିଲାବାଦ|
Bhinga|भिनगा|ଭିନଗା|
Robertsganj|रॉबर्ट्सगंज|ରବର୍ଟସଗଞ୍ଜ|
Gopeshwar|गोपेश्वर|ଗୋପେଶ୍ୱର|
Pauri|पौड़ी|ପୌଡ଼ୀ|
Tehri|टिहरी|ଟିହରୀ|
Rudrapur|रुद्रपुर|ରୁଦ୍ରପୁର|
Suri|सिउड़ी|ସିଉଡ଼ି|Siuri
Balurghat|बालुरघाट|ବାଲୁରଘାଟ|
Baharampur|बहरमपुर|ବହରମପୁର|
Krishnanagar|कृष्णानगर|କୃଷ୍ଣନଗର|
Barasat|बारासात|ବାରାସତ|
Medinipur|मेदिनीपुर|ମେଦିନୀପୁର|Midnapore
Bardhaman|बर्धमान|ବର୍ଦ୍ଧମାନ|Barddhaman
Tamluk|तमलुक|ତମଲୁକ|
Raiganj|रायगंज|ରାୟଗଞ୍ଜ|
Mohali|मोहाली|ମୋହାଲି|
`;

export interface TownLabel {
  en: string;
  hi: string;
  or: string;
  /** Every spelling (lower case) that means this town, its own name first. */
  keys: string[];
}

export const TOWN_LABELS: readonly TownLabel[] = TOWN_LABEL_LINES.trim()
  .split('\n')
  .map((line) => {
    const [en, hi, or, other] = line.split('|');
    return { en, hi, or, keys: [en, ...(other ? other.split(',') : [])].map((k) => k.trim().toLowerCase()) };
  });
