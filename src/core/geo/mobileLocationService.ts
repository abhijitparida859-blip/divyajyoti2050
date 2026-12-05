import {
  OdishaCityLocation,
  buildDistrictLocationId,
  inferStateFromLocation,
} from '../panjika/odia_calendar_engine';
import {
  findNearestPanIndiaLocationAsync,
  getDistrictsForStateSync,
  getStateTrilingualLabelSync,
} from './indiaOfflineSearch';
import { resolveCanonicalDistrictAndState } from './indiaOfficialDistricts';

export const ALL_30_ODISHA_DISTRICTS: OdishaCityLocation[] = [
  // --- 1. Puri & Central Coastal Odisha ---
  { id: 'puri', nameOr: 'ପୁରୀ (ଶ୍ରୀକ୍ଷେତ୍ର)', nameHi: 'पुरी (श्रीक्षेत्र)', nameEn: 'Puri (Srikshetra)', lat: 19.8135, lon: 85.8312, districtOr: 'ପୁରୀ', stateEn: 'Odisha' },
  { id: 'bhubaneswar', nameOr: 'ଭୁବନେଶ୍ୱର (ଏକାମ୍ର)', nameHi: 'भुवनेश्वर (एकाम्र)', nameEn: 'Bhubaneswar', lat: 20.2961, lon: 85.8245, districtOr: 'ଖୋର୍ଦ୍ଧା', stateEn: 'Odisha' },
  { id: 'cuttack', nameOr: 'କଟକ (ଅଭିନବ ବାରବାଟୀ)', nameHi: 'कटक (बारबाटी)', nameEn: 'Cuttack', lat: 20.4625, lon: 85.8830, districtOr: 'କଟକ', stateEn: 'Odisha' },
  { id: 'konark', nameOr: 'କୋଣାର୍କ (ଅର୍କକ୍ଷେତ୍ର)', nameHi: 'कोणार्क (अर्कक्षेत्र)', nameEn: 'Konark', lat: 19.8876, lon: 86.0945, districtOr: 'ପୁରୀ', stateEn: 'Odisha' },
  { id: 'khordha', nameOr: 'ଖୋର୍ଦ୍ଧା (ବରୁଣେଇ ପୀଠ)', nameHi: 'खोर्धा', nameEn: 'Khordha', lat: 20.1800, lon: 85.6200, districtOr: 'ଖୋର୍ଦ୍ଧା', stateEn: 'Odisha' },
  { id: 'kendrapara', nameOr: 'କେନ୍ଦ୍ରାପଡ଼ା (ତୁଳସୀକ୍ଷେତ୍ର)', nameHi: 'केन्द्रापड़ा', nameEn: 'Kendrapara', lat: 20.5015, lon: 86.4229, districtOr: 'କେନ୍ଦ୍ରାପଡ଼ା', stateEn: 'Odisha' },
  { id: 'jagatsinghpur', nameOr: 'ଜଗତସିଂହପୁର (ପାରାଦୀପ)', nameHi: 'जगतसिंहपुर', nameEn: 'Jagatsinghpur', lat: 20.2644, lon: 86.1717, districtOr: 'ଜଗତସିଂହପୁର', stateEn: 'Odisha' },
  { id: 'jajpur', nameOr: 'ଯାଜପୁର (ବିରଜାକ୍ଷେତ୍ର)', nameHi: 'जाजपुर (बिरजा)', nameEn: 'Jajpur (Biraja)', lat: 20.8523, lon: 86.3385, districtOr: 'ଯାଜପୁର', stateEn: 'Odisha' },
  { id: 'nayagarh', nameOr: 'ନୟାଗଡ଼ (କଣ୍ଟିଲୋ ନୀଳମାଧବ)', nameHi: 'नयागढ़', nameEn: 'Nayagarh', lat: 20.1300, lon: 85.1000, districtOr: 'ନୟାଗଡ଼', stateEn: 'Odisha' },

  // --- 2. Northern Odisha ---
  { id: 'balasore', nameOr: 'ବାଲେଶ୍ୱର (ଚାନ୍ଦିପୁର)', nameHi: 'बालेश्वर', nameEn: 'Balasore', lat: 21.4934, lon: 86.9135, districtOr: 'ବାଲେଶ୍ୱର', stateEn: 'Odisha' },
  { id: 'bhadrak', nameOr: 'ଭଦ୍ରକ (ମା’ ଭଦ୍ରକାଳୀ)', nameHi: 'भद्रक', nameEn: 'Bhadrak', lat: 21.0574, lon: 86.4959, districtOr: 'ଭଦ୍ରକ', stateEn: 'Odisha' },
  { id: 'baripada', nameOr: 'ବାରିପଦା (ମୟୂରଭଞ୍ଜ)', nameHi: 'बारीपदा', nameEn: 'Baripada', lat: 21.9346, lon: 86.7329, districtOr: 'ମୟୂରଭଞ୍ଜ', stateEn: 'Odisha' },
  { id: 'keonjhar', nameOr: 'କେନ୍ଦୁଝର (ଘଟଗାଁ ତାରିଣୀ)', nameHi: 'केंदुझर (घटगांव)', nameEn: 'Keonjhar', lat: 21.6289, lon: 85.5817, districtOr: 'କେନ୍ଦୁଝର', stateEn: 'Odisha' },

  // --- 3. Western Odisha ---
  { id: 'sambalpur', nameOr: 'ସମ୍ବଲପୁର (ମା’ ସମଲେଶ୍ୱରୀ)', nameHi: 'संबलपुर', nameEn: 'Sambalpur', lat: 21.4669, lon: 83.9812, districtOr: 'ସମ୍ବଲପୁର', stateEn: 'Odisha' },
  { id: 'rourkela', nameOr: 'ରାଉରକେଲା (ବେଦବ୍ୟାସ ପୀଠ)', nameHi: 'राउरकेला', nameEn: 'Rourkela', lat: 22.2604, lon: 84.8536, districtOr: 'ସୁନ୍ଦରଗଡ଼', stateEn: 'Odisha' },
  { id: 'sundargarh', nameOr: 'ସୁନ୍ଦରଗଡ଼', nameHi: 'सुंदरगढ़', nameEn: 'Sundargarh', lat: 22.1200, lon: 84.0300, districtOr: 'ସୁନ୍ଦରଗଡ଼', stateEn: 'Odisha' },
  { id: 'bargarh', nameOr: 'ବରଗଡ଼ (ଧନୁଯାତ୍ରା ପୀଠ)', nameHi: 'बरगढ़ (धनुयात्रा)', nameEn: 'Bargarh', lat: 21.3333, lon: 83.6167, districtOr: 'ବରଗଡ଼', stateEn: 'Odisha' },
  { id: 'jharsuguda', nameOr: 'ଝାରସୁଗୁଡ଼ା', nameHi: 'झारसुगुड़ा', nameEn: 'Jharsuguda', lat: 21.8554, lon: 84.0062, districtOr: 'ଝାରସୁଗୁଡ଼ା', stateEn: 'Odisha' },
  { id: 'balangir', nameOr: 'ବଲାଙ୍ଗୀର (ପାଟଣେଶ୍ୱରୀ)', nameHi: 'बलांगीर', nameEn: 'Balangir', lat: 20.7107, lon: 83.4862, districtOr: 'ବଲାଙ୍ଗୀର', stateEn: 'Odisha' },
  { id: 'sonepur', nameOr: 'ସୁବର୍ଣ୍ଣପୁର (ସୋନପୁର)', nameHi: 'सोनपुर', nameEn: 'Subarnapur', lat: 20.8333, lon: 83.9167, districtOr: 'ସୁବର୍ଣ୍ଣପୁର', stateEn: 'Odisha' },
  { id: 'nuapada', nameOr: 'ନୂଆପଡ଼ା (ପାତୋରା ଡ୍ୟାମ୍)', nameHi: 'नुआपड़ा', nameEn: 'Nuapada', lat: 20.8333, lon: 82.5500, districtOr: 'ନୂଆପଡ଼ା', stateEn: 'Odisha' },
  { id: 'kalahandi', nameOr: 'ଭବାନୀପାଟଣା (ମାଣିକେଶ୍ୱରୀ)', nameHi: 'भवानीपटना', nameEn: 'Bhawanipatna (Kalahandi)', lat: 19.9000, lon: 83.1667, districtOr: 'କଳାହାଣ୍ଡି', stateEn: 'Odisha' },
  { id: 'boudh', nameOr: 'ବୌଦ୍ଧ (ରାମନାଥ ପୀଠ)', nameHi: 'बौध', nameEn: 'Boudh', lat: 20.8400, lon: 84.3200, districtOr: 'ବୌଦ୍ଧ', stateEn: 'Odisha' },
  { id: 'deogarh', nameOr: 'ଦେବଗଡ଼ (ପ୍ରଧାନପାଟ)', nameHi: 'देवगढ़', nameEn: 'Deogarh', lat: 21.5300, lon: 84.7300, districtOr: 'ଦେବଗଡ଼', stateEn: 'Odisha' },
  { id: 'angul', nameOr: 'ଅନୁଗୋଳ (ତାଳଚେର)', nameHi: 'अंगुल', nameEn: 'Angul', lat: 20.8406, lon: 85.1017, districtOr: 'ଅନୁଗୋଳ', stateEn: 'Odisha' },
  { id: 'dhenkanal', nameOr: 'ଢେଙ୍କାନାଳ (କପିଳାସ ଚନ୍ଦ୍ରଶେଖର)', nameHi: 'ढेंकानाल (कपिलास)', nameEn: 'Dhenkanal', lat: 20.6667, lon: 85.6000, districtOr: 'ଢେଙ୍କାନାଳ', stateEn: 'Odisha' },

  // --- 4. Southern Odisha ---
  { id: 'berhampur', nameOr: 'ବ୍ରହ୍ମପୁର (ରେଶମ ନଗରୀ)', nameHi: 'ब्रह्मपुर', nameEn: 'Berhampur', lat: 19.3150, lon: 84.7941, districtOr: 'ଗଞ୍ଜାମ', stateEn: 'Odisha' },
  { id: 'paralakhemundi', nameOr: 'ପାରଳାଖେମୁଣ୍ଡି (ମହେନ୍ଦ୍ରଗିରି)', nameHi: 'पारलाखेमुंडी', nameEn: 'Paralakhemundi', lat: 18.7800, lon: 84.0800, districtOr: 'ଗଜପତି', stateEn: 'Odisha' },
  { id: 'koraput', nameOr: 'କୋରାପୁଟ (ଦେଓମାଳୀ ପର୍ବତ)', nameHi: 'कोरापुट', nameEn: 'Koraput', lat: 18.8135, lon: 82.7126, districtOr: 'କୋରାପୁଟ', stateEn: 'Odisha' },
  { id: 'jeypore', nameOr: 'ଜୟପୁର (ଘାଟି ନଗରୀ)', nameHi: 'जयपुर (ओडिशा)', nameEn: 'Jeypore', lat: 18.8500, lon: 82.5667, districtOr: 'କୋରାପୁଟ', stateEn: 'Odisha' },
  { id: 'rayagada', nameOr: 'ରାୟଗଡ଼ା (ମାଝୀଘରିଆଣୀ)', nameHi: 'रायगड़ा', nameEn: 'Rayagada', lat: 19.1667, lon: 83.4167, districtOr: 'ରାୟଗଡ଼ା', stateEn: 'Odisha' },
  { id: 'nabarangpur', nameOr: 'ନବରଙ୍ଗପୁର (ମା’ ଭଣ୍ଡାରଘରଣୀ)', nameHi: 'नवरंगपुर', nameEn: 'Nabarangpur', lat: 19.2333, lon: 82.5500, districtOr: 'ନବରଙ୍ଗପୁର', stateEn: 'Odisha' },
  { id: 'malkangiri', nameOr: 'ମାଲକାନଗିରି (ବାଲିମେଳା)', nameHi: 'मलकानगिरी', nameEn: 'Malkangiri', lat: 18.3500, lon: 81.9000, districtOr: 'ମାଲକାନଗିରି', stateEn: 'Odisha' },
  { id: 'phulbani', nameOr: 'ଫୁଲବାଣୀ (କନ୍ଧମାଳ ହଳଦୀ)', nameHi: 'फुलबनी', nameEn: 'Phulbani (Kandhamal)', lat: 20.4700, lon: 84.2300, districtOr: 'କନ୍ଧମାଳ', stateEn: 'Odisha' },

  // --- 5. Major Indian Metros (State-Matched) ---
  { id: 'delhi', nameOr: 'ନୂଆଦିଲ୍ଲୀ (ଦିଲ୍ଲୀ)', nameHi: 'नई दिल्ली (दिल्ली)', nameEn: 'New Delhi', lat: 28.6139, lon: 77.2090, districtOr: 'ଦିଲ୍ଲୀ', stateEn: 'Delhi' },
  { id: 'kolkata', nameOr: 'କୋଲକାତା (ପଶ୍ଚିମବଙ୍ଗ)', nameHi: 'कोलकाता (पश्चिम बंगाल)', nameEn: 'Kolkata', lat: 22.5726, lon: 88.3639, districtOr: 'ପଶ୍ଚିମବଙ୍ଗ', stateEn: 'West Bengal' },
  { id: 'mumbai', nameOr: 'ମୁମ୍ବାଇ (ମହାରାଷ୍ଟ୍ର)', nameHi: 'मुंबई (महाराष्ट्र)', nameEn: 'Mumbai', lat: 19.0760, lon: 72.8777, districtOr: 'ମହାରାଷ୍ଟ୍ର', stateEn: 'Maharashtra' },
  { id: 'bengaluru', nameOr: 'ବେଙ୍ଗାଲୁରୁ (କର୍ଣ୍ଣାଟକ)', nameHi: 'बेंगलुरु (कर्नाटक)', nameEn: 'Bengaluru', lat: 12.9716, lon: 77.5946, districtOr: 'କର୍ଣ୍ଣାଟକ', stateEn: 'Karnataka' },
  { id: 'hyderabad', nameOr: 'ହାଇଦ୍ରାବାଦ (ତେଲେଙ୍ଗାନା)', nameHi: 'हैदराबाद (तेलंगाना)', nameEn: 'Hyderabad', lat: 17.3850, lon: 78.4867, districtOr: 'ତେଲେଙ୍ଗାନା', stateEn: 'Telangana' },
  { id: 'chennai', nameOr: 'ଚେନ୍ନାଇ (ତାମିଲନାଡ଼ୁ)', nameHi: 'चेन्नई (तमिलनाडु)', nameEn: 'Chennai', lat: 13.0827, lon: 80.2707, districtOr: 'ତାମିଲନାଡ଼ୁ', stateEn: 'Tamil Nadu' },
  { id: 'surat', nameOr: 'ସୁରଟ (ଗୁଜରାଟ)', nameHi: 'सूरत (गुजरात)', nameEn: 'Surat', lat: 21.1702, lon: 72.8311, districtOr: 'ଗୁଜରାଟ', stateEn: 'Gujarat' },
];

/**
 * Major Indian State Capitals, Jyotirlinga / Shakti Peetha Cities & Regional Hubs (GeoNames coordinates)
 */
export const PAN_INDIA_MAJOR_CITIES: OdishaCityLocation[] = [
  { id: 'in_jaipur', nameOr: 'ଜୟପୁର (ରାଜସ୍ଥାନ)', nameHi: 'जयपुर (राजस्थान)', nameEn: 'Jaipur', lat: 26.9196, lon: 75.7878, districtOr: 'ରାଜସ୍ଥାନ', stateEn: 'Rajasthan' },
  { id: 'in_lucknow', nameOr: 'ଲକ୍ଷ୍ନୌ (ଉତ୍ତରପ୍ରଦେଶ)', nameHi: 'लखनऊ (उत्तर प्रदेश)', nameEn: 'Lucknow', lat: 26.8393, lon: 80.9231, districtOr: 'ଉତ୍ତରପ୍ରଦେଶ', stateEn: 'Uttar Pradesh' },
  { id: 'in_varanasi', nameOr: 'ବାରଣାସୀ (କାଶୀ ବିଶ୍ୱନାଥ)', nameHi: 'वाराणसी (काशी)', nameEn: 'Varanasi', lat: 25.3167, lon: 83.0104, districtOr: 'ଉତ୍ତରପ୍ରଦେଶ', stateEn: 'Uttar Pradesh' },
  { id: 'in_patna', nameOr: 'ପାଟନା (ବିହାର)', nameHi: 'पटना (बिहार)', nameEn: 'Patna', lat: 25.5941, lon: 85.1356, districtOr: 'ବିହାର', stateEn: 'Bihar' },
  { id: 'in_ahmedabad', nameOr: 'ଅହମ୍ମଦାବାଦ (ଗୁଜରାଟ)', nameHi: 'अहमदाबाद (गुजरात)', nameEn: 'Ahmedabad', lat: 23.0258, lon: 72.5873, districtOr: 'ଗୁଜରାଟ', stateEn: 'Gujarat' },
  { id: 'in_pune', nameOr: 'ପୁଣେ (ମହାରାଷ୍ଟ୍ର)', nameHi: 'पुणे (महाराष्ट्र)', nameEn: 'Pune', lat: 18.5196, lon: 73.8554, districtOr: 'ମହାରାଷ୍ଟ୍ର', stateEn: 'Maharashtra' },
  { id: 'in_nagpur', nameOr: 'ନାଗପୁର (ମହାରାଷ୍ଟ୍ର)', nameHi: 'नागपुर (महाराष्ट्र)', nameEn: 'Nagpur', lat: 21.1463, lon: 79.0849, districtOr: 'ମହାରାଷ୍ଟ୍ର', stateEn: 'Maharashtra' },
  { id: 'in_bhopal', nameOr: 'ଭୋପାଳ (ମଧ୍ୟପ୍ରଦେଶ)', nameHi: 'भोपाल (मध्य प्रदेश)', nameEn: 'Bhopal', lat: 23.2547, lon: 77.4029, districtOr: 'ମଧ୍ୟପ୍ରଦେଶ', stateEn: 'Madhya Pradesh' },
  { id: 'in_indore', nameOr: 'ଇନ୍ଦୋର (ମଧ୍ୟପ୍ରଦେଶ)', nameHi: 'इंदौर (मध्य प्रदेश)', nameEn: 'Indore', lat: 22.7179, lon: 75.8333, districtOr: 'ମଧ୍ୟପ୍ରଦେଶ', stateEn: 'Madhya Pradesh' },
  { id: 'in_chandigarh', nameOr: 'ଚଣ୍ଡିଗଡ଼', nameHi: 'चंडीगढ़', nameEn: 'Chandigarh', lat: 30.7363, lon: 76.7884, districtOr: 'ଚଣ୍ଡିଗଡ଼', stateEn: 'Chandigarh' },
  { id: 'in_amritsar', nameOr: 'ଅମୃତସର (ପଞ୍ଜାବ)', nameHi: 'अमृतसर (पंजाब)', nameEn: 'Amritsar', lat: 31.6223, lon: 74.8753, districtOr: 'ପଞ୍ଜାବ', stateEn: 'Punjab' },
  { id: 'in_guwahati', nameOr: 'ଗୌହାଟୀ (କାମାକ୍ଷା)', nameHi: 'गुवाहाटी (कामाख्या)', nameEn: 'Guwahati', lat: 26.1844, lon: 91.7458, districtOr: 'ଆସାମ', stateEn: 'Assam' },
  { id: 'in_kochi', nameOr: 'କୋଚି (କେରଳ)', nameHi: 'कोच्चि (केरल)', nameEn: 'Kochi', lat: 9.9399, lon: 76.2602, districtOr: 'କେରଳ', stateEn: 'Kerala' },
  { id: 'in_trivandrum', nameOr: 'ତିରୁଅନନ୍ତପୁରମ (କେରଳ)', nameHi: 'तिरुवनंतपुरम (केरल)', nameEn: 'Thiruvananthapuram', lat: 8.4855, lon: 76.9492, districtOr: 'କେରଳ', stateEn: 'Kerala' },
  { id: 'in_visakhapatnam', nameOr: 'ବିଶାଖାପାଟଣା (ଆନ୍ଧ୍ର)', nameHi: 'विशाखापट्टनम (आंध्र प्रदेश)', nameEn: 'Visakhapatnam', lat: 17.6801, lon: 83.2016, districtOr: 'ଆନ୍ଧ୍ରପ୍ରଦେଶ', stateEn: 'Andhra Pradesh' },
  { id: 'in_ranchi', nameOr: 'ରାଞ୍ଚି (ଝାଡ଼ଖଣ୍ଡ)', nameHi: 'रांची (झारखंड)', nameEn: 'Ranchi', lat: 23.3432, lon: 85.3094, districtOr: 'ଝାଡ଼ଖଣ୍ଡ', stateEn: 'Jharkhand' },
  { id: 'in_raipur', nameOr: 'ରାୟପୁର (ଛତିଶଗଡ଼)', nameHi: 'रायपुर (छत्तीसगढ़)', nameEn: 'Raipur', lat: 21.2333, lon: 81.6333, districtOr: 'ଛତିଶଗଡ଼', stateEn: 'Chhattisgarh' },
  { id: 'in_dehradun', nameOr: 'ଦେହରାଦୁନ (ଉତ୍ତରାଖଣ୍ଡ)', nameHi: 'देहरादून (उत्तराखंड)', nameEn: 'Dehradun', lat: 30.3244, lon: 78.0339, districtOr: 'ଉତ୍ତରାଖଣ୍ଡ', stateEn: 'Uttarakhand' },
  { id: 'in_shimla', nameOr: 'ଶିମଳା (ହିମାଚଳ)', nameHi: 'शिमला (हिमाचल प्रदेश)', nameEn: 'Shimla', lat: 31.1044, lon: 77.1666, districtOr: 'ହିମାଚଳ ପ୍ରଦେଶ', stateEn: 'Himachal Pradesh' },
  { id: 'in_srinagar', nameOr: 'ଶ୍ରୀନଗର (ଜାମ୍ମୁ-କାଶ୍ମୀର)', nameHi: 'श्रीनगर (जम्मू-कश्मीर)', nameEn: 'Srinagar', lat: 34.0857, lon: 74.8055, districtOr: 'ଜାମ୍ମୁ ଓ କାଶ୍ମୀର', stateEn: 'Jammu and Kashmir' },
  { id: 'in_leh', nameOr: 'ଲେହ (ଲଦାଖ)', nameHi: 'लेह (लद्दाख)', nameEn: 'Leh', lat: 34.1650, lon: 77.5840, districtOr: 'ଲଦାଖ', stateEn: 'Ladakh' },
  { id: 'in_panaji', nameOr: 'ପାଣାଜୀ / ପଞ୍ଜୀମ (ଗୋଆ)', nameHi: 'पणजी (गोवा)', nameEn: 'Panaji (Goa)', lat: 15.4957, lon: 73.8262, districtOr: 'ଗୋଆ', stateEn: 'Goa' },
  { id: 'in_imphal', nameOr: 'ଇମ୍ଫାଲ (ମଣିପୁର)', nameHi: 'इम्फाल (मणिपुर)', nameEn: 'Imphal', lat: 24.8081, lon: 93.9442, districtOr: 'ମଣିପୁର', stateEn: 'Manipur' },
  { id: 'in_gangtok', nameOr: 'ଗ୍ୟାଙ୍ଗଟକ୍ (ସିକ୍କିମ)', nameHi: 'गंगटोक (सिक्किम)', nameEn: 'Gangtok', lat: 27.3257, lon: 88.6122, districtOr: 'ସିକ୍କିମ', stateEn: 'Sikkim' },
  { id: 'in_agartala', nameOr: 'ଅଗରତଲା (ତ୍ରିପୁରା)', nameHi: 'अगरतला (त्रिपुरा)', nameEn: 'Agartala', lat: 23.8361, lon: 91.2794, districtOr: 'ତ୍ରିପୁରା', stateEn: 'Tripura' },
  { id: 'in_portblair', nameOr: 'ପୋର୍ଟ ବ୍ଲେୟାର୍ (ଆଣ୍ଡାମାନ)', nameHi: 'पोर्ट ब्लेयर (अंडमान)', nameEn: 'Port Blair', lat: 11.6661, lon: 92.7464, districtOr: 'ଦକ୍ଷିଣ ଆଣ୍ଡାମାନ', stateEn: 'Andaman and Nicobar Islands' },
  { id: 'in_gurugram', nameOr: 'ଗୁରୁଗ୍ରାମ (ହରିୟାଣା)', nameHi: 'गुरुग्राम (हरियाणा)', nameEn: 'Gurugram', lat: 28.4595, lon: 77.0266, districtOr: 'ହରିୟାଣା', stateEn: 'Haryana' },
  { id: 'in_itanagar', nameOr: 'ଇଟାନଗର (ଅରୁଣାଚଳ)', nameHi: 'ईटानगर (अरुणाचल)', nameEn: 'Itanagar', lat: 27.0844, lon: 93.6053, districtOr: 'ଅରୁଣାଚଳ ପ୍ରଦେଶ', stateEn: 'Arunachal Pradesh' },
  { id: 'in_shillong', nameOr: 'ଶିଲଂ (ମେଘାଳୟ)', nameHi: 'शिलॉन्ग (मेघालय)', nameEn: 'Shillong', lat: 25.5788, lon: 91.8933, districtOr: 'ମେଘାଳୟ', stateEn: 'Meghalaya' },
  { id: 'in_aizawl', nameOr: 'ଆଇଜଲ (ମିଜୋରାମ)', nameHi: 'आइजोल (मिजोरम)', nameEn: 'Aizawl', lat: 23.7271, lon: 92.7176, districtOr: 'ମିଜୋରାମ', stateEn: 'Mizoram' },
  { id: 'in_kohima', nameOr: 'କୋହିମା (ନାଗାଲାଣ୍ଡ)', nameHi: 'कोहिमा (नागालैंड)', nameEn: 'Kohima', lat: 25.6751, lon: 94.1086, districtOr: 'ନାଗାଲାଣ୍ଡ', stateEn: 'Nagaland' },
  { id: 'in_puducherry', nameOr: 'ପୁଦୁଚେରୀ', nameHi: 'पुदुचेरी', nameEn: 'Puducherry', lat: 11.9416, lon: 79.8083, districtOr: 'ପୁଦୁଚେରୀ', stateEn: 'Puducherry' },
  { id: 'in_silvassa', nameOr: 'ସିଲଭାସା (ଦାଦରା ଓ ଦମନ)', nameHi: 'सिलवासा (दादरा व दमन)', nameEn: 'Silvassa (DNH & DD)', lat: 20.2766, lon: 73.0083, districtOr: 'ଦାଦ୍ରା ଓ ନଗର ହାବେଳୀ', stateEn: 'Dadra and Nagar Haveli and Daman and Diu' },
  { id: 'in_kavaratti', nameOr: 'କବରତ୍ତୀ (ଲାକ୍ଷାଦ୍ୱୀପ)', nameHi: 'कवरत्ती (लक्षद्वीप)', nameEn: 'Kavaratti (Lakshadweep)', lat: 10.5667, lon: 72.6417, districtOr: 'ଲାକ୍ଷାଦ୍ୱୀପ', stateEn: 'Lakshadweep' },
];

/**
 * Calculates great-circle distance between two coordinates in Kilometers (Haversine formula)
 */
export function calculateHaversineDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth radius in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Finds the nearest canonical Odisha/Indian city to given coordinates
 */
export function findNearestOdishaCity(lat: number, lon: number): OdishaCityLocation {
  let nearestCity = ALL_30_ODISHA_DISTRICTS[0];
  let minDistance = Infinity;

  for (const city of ALL_30_ODISHA_DISTRICTS) {
    const dist = calculateHaversineDistanceKm(lat, lon, city.lat, city.lon);
    if (dist < minDistance) {
      minDistance = dist;
      nearestCity = city;
    }
  }

  return nearestCity;
}

const STORAGE_KEY = 'divyajyoti_active_city_v1';
export const LOCATION_CHANGED_EVENT = 'divyajyoti:location-changed';

/**
 * Saves user selected city to localStorage and notifies synchronized views
 */
export function saveUserLocation(loc: OdishaCityLocation): void {
  try {
    const store =
      typeof window !== 'undefined' && window.localStorage
        ? window.localStorage
        : typeof localStorage !== 'undefined'
        ? localStorage
        : null;
    if (store) {
      store.setItem(STORAGE_KEY, JSON.stringify(loc));
    }
    if (
      typeof window !== 'undefined' &&
      typeof window.dispatchEvent === 'function' &&
      typeof CustomEvent === 'function'
    ) {
      try {
        window.dispatchEvent(new CustomEvent(LOCATION_CHANGED_EVENT, { detail: loc }));
      } catch {
        /* noop for minimal test shims */
      }
    }
  } catch (err) {
    console.warn('Could not save location to localStorage:', err);
  }
}

const LEGACY_TEXT_HEALS: readonly [string, string][] = [
  ['ଜଗତ୍ସିଙ୍ହପୁର', 'ଜଗତସିଂହପୁର'],
  ['ଅଙୁଲ', 'ଅନୁଗୋଳ'],
  ['ବର୍ଗର୍ହ', 'ବରଗଡ଼'],
  ['ନୟଗର୍ହ', 'ନୟାଗଡ଼'],
  ['ସୁନ୍ଦେର୍ଗର୍ହ', 'ସୁନ୍ଦରଗଡ଼'],
  ['କେଓନ୍ଝର୍ଗର୍ହ', 'କେନ୍ଦୁଝର'],
  ['ଧେନ୍କନଲ', 'ଢେଙ୍କାନାଳ'],
  ['କେନ୍ଦ୍ରପର', 'କେନ୍ଦ୍ରାପଡ଼ା'],
  ['ନବରଙପୁର', 'ନବରଙ୍ଗପୁର'],
  ['ନୁଅପଦ', 'ନୂଆପଡ଼ା'],
  ['ରୟଗଦ', 'ରାୟଗଡ଼ା'],
  ['ମଲ୍କଙିରି', 'ମାଲକାନଗିରି'],
  ['ବୁxଅର', 'ବକ୍ସର'],
  ['जगत्सिङ्हपुर', 'जगतसिंहपुर'],
  ['बुxअर', 'बक्सर'],
  ['बर्गर्ह', 'बरगढ़'],
  ['नयगर्ह', 'नयागढ़'],
  ['सुन्देर्गर्ह', 'सुंदरगढ़'],
];

function applyLegacyTextHeals(text: string): string {
  let out = text || '';
  for (const [bad, good] of LEGACY_TEXT_HEALS) {
    if (out.includes(bad)) out = out.split(bad).join(good);
  }
  if (/ଖୋର୍ଦ(?!୍ଧ)/.test(out)) {
    out = out.replace(/ଖୋର୍ଦ(?!୍ଧ)/g, 'ଖୋର୍ଦ୍ଧା');
  }
  return out;
}

/**
 * Heals stale or corrupted saved locations from previous app versions in localStorage.
 */
export function healSavedUserLocation(loc: OdishaCityLocation): OdishaCityLocation {
  if (!loc || typeof loc !== 'object') return loc;

  const presetMatch =
    ALL_30_ODISHA_DISTRICTS.find(c => c.id === loc.id) ||
    PAN_INDIA_MAJOR_CITIES.find(c => c.id === loc.id);
  if (presetMatch) {
    return { ...presetMatch };
  }

  let next: OdishaCityLocation = {
    ...loc,
    nameOr: applyLegacyTextHeals(loc.nameOr),
    nameHi: applyLegacyTextHeals(loc.nameHi),
    nameEn: applyLegacyTextHeals(loc.nameEn),
    districtOr: applyLegacyTextHeals(loc.districtOr),
  };

  if (next.id?.startsWith('dist_')) {
    const inferredSt = inferStateFromLocation(next);
    const rawDist = (next.nameEn || '').replace(/\s*\([^)]+\)\s*$/, '').trim();
    const resolved = resolveCanonicalDistrictAndState(rawDist, next.stateEn || inferredSt);
    if (resolved.district) {
      const stLabel = getStateTrilingualLabelSync(resolved.stateEn);
      const sameName = resolved.district.en.toLowerCase() === stLabel.en.toLowerCase();
      next = {
        ...next,
        id: buildDistrictLocationId(resolved.stateEn, resolved.district.en),
        stateEn: resolved.stateEn,
        districtOr: resolved.district.or,
        nameEn: sameName ? resolved.district.en : `${resolved.district.en} (${stLabel.en})`,
        nameHi: sameName ? resolved.district.hi : `${resolved.district.hi} (${stLabel.hi})`,
        nameOr: sameName ? resolved.district.or : `${resolved.district.or} (${stLabel.or})`,
        lat: resolved.district.lat,
        lon: resolved.district.lon,
      };
    }
  }

  const canonicalStateEn = inferStateFromLocation(next);
  if (canonicalStateEn && next.stateEn !== canonicalStateEn) {
    next = { ...next, stateEn: canonicalStateEn };
  }

  return next;
}

/**
 * Returns the flagship capital / spiritual hub location for any of the 36 Indian States & UTs (0ms sync).
 */
export function getRepresentativeLocationForState(stateEn: string): OdishaCityLocation {
  const clean = (stateEn || '').trim();
  if (!clean || clean === 'Odisha') {
    return ALL_30_ODISHA_DISTRICTS[0]; // Puri (Srikshetra)
  }

  const STATE_PRIMARY_PRESET_ID: Record<string, string> = {
    'Uttar Pradesh': 'in_varanasi',
    Maharashtra: 'mumbai',
    Gujarat: 'in_ahmedabad',
    Kerala: 'in_kochi',
    'Madhya Pradesh': 'in_bhopal',
  };
  const preferredId = STATE_PRIMARY_PRESET_ID[clean];
  if (preferredId) {
    const hit =
      PAN_INDIA_MAJOR_CITIES.find((c) => c.id === preferredId) ||
      ALL_30_ODISHA_DISTRICTS.find((c) => c.id === preferredId);
    if (hit) return { ...hit };
  }

  const preset =
    PAN_INDIA_MAJOR_CITIES.find((c) => c.stateEn?.toLowerCase() === clean.toLowerCase()) ||
    ALL_30_ODISHA_DISTRICTS.find((c) => c.stateEn?.toLowerCase() === clean.toLowerCase());
  if (preset) {
    return { ...preset };
  }

  const dists = getDistrictsForStateSync(clean);
  if (dists.length > 0) {
    const d = dists[0];
    const stLabel = getStateTrilingualLabelSync(d.stateEn);
    const sameName = d.en.toLowerCase() === stLabel.en.toLowerCase();
    return {
      id: buildDistrictLocationId(d.stateEn, d.en),
      nameEn: sameName ? d.en : `${d.en} (${stLabel.en})`,
      nameHi: sameName ? d.hi : `${d.hi} (${stLabel.hi})`,
      nameOr: sameName ? d.or : `${d.or} (${stLabel.or})`,
      lat: d.lat,
      lon: d.lon,
      districtOr: d.or,
      stateEn: d.stateEn,
    };
  }

  return ALL_30_ODISHA_DISTRICTS[0];
}

export const PANJIKA_EDITION_STORAGE_KEY = 'divyajyoti_selected_panjika_v1';
export const PANJIKA_EDITION_CHANGED_EVENT = 'divyajyoti:panjika-edition-changed';

export function getSavedPanjikaEdition(): string | null {
  try {
    const store =
      typeof window !== 'undefined' && window.localStorage
        ? window.localStorage
        : typeof localStorage !== 'undefined'
        ? localStorage
        : null;
    if (store) {
      const val = store.getItem(PANJIKA_EDITION_STORAGE_KEY);
      return val && val.trim() ? val.trim() : null;
    }
  } catch {
    /* ignore storage errors */
  }
  return null;
}

export function saveSelectedPanjikaEdition(editionId: string): void {
  const clean = (editionId || '').trim();
  if (!clean) return;
  try {
    const store =
      typeof window !== 'undefined' && window.localStorage
        ? window.localStorage
        : typeof localStorage !== 'undefined'
        ? localStorage
        : null;
    if (store) {
      store.setItem(PANJIKA_EDITION_STORAGE_KEY, clean);
    }
  } catch {
    /* ignore storage errors */
  }
  try {
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new CustomEvent<string>(PANJIKA_EDITION_CHANGED_EVENT, { detail: clean }));
    }
  } catch {
    /* ignore dispatch errors */
  }
}

/**
 * Retrieves saved user location from localStorage (automatically healing legacy entries)
 */
export function getSavedUserLocation(): OdishaCityLocation | null {
  try {
    const store =
      typeof window !== 'undefined' && window.localStorage
        ? window.localStorage
        : typeof localStorage !== 'undefined'
        ? localStorage
        : null;
    if (store) {
      const stored = store.getItem(STORAGE_KEY);
      if (stored && stored.trim().startsWith('{')) {
        const parsed = JSON.parse(stored) as OdishaCityLocation;
        return healSavedUserLocation(parsed);
      }
    }
  } catch (err) {
    console.warn('Could not load location from localStorage:', err);
  }
  return null;
}

/**
 * Requests device GPS with 100% offline fallback:
 * 1. Uses on-device Geolocation (quick cellular/wifi/GPS fix)
 * 2. Matches nearest canonical Odisha/India city via offline Haversine math
 * 3. Falls back cleanly to saved offline location or Puri (zero IP/external API calls)
 */
export async function requestMobileGPSLocation(): Promise<{
  success: boolean;
  location: OdishaCityLocation;
  isExactGps: boolean;
  message: { or: string; hi: string; en: string };
}> {
  // Step 1: Check if browser/WebView supports Geolocation
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    const fallback = ALL_30_ODISHA_DISTRICTS[0];
    return {
      success: false,
      location: fallback,
      isExactGps: false,
      message: {
        or: 'ଆପଣଙ୍କ ବ୍ରାଉଜର୍‌ରେ GPS ସୁବିଧା ନାହିଁ। ଶ୍ରୀକ୍ଷେତ୍ର ପୁରୀ ମାନକ ସ୍ଥିର କରାଗଲା।',
        hi: 'आपके ब्राउज़र में जीपीएस सुविधा नहीं है। श्रीक्षेत्र पुरी डिफ़ॉल्ट सेट किया गया।',
        en: 'Geolocation not supported by this browser. Defaulting to Puri.'
      }
    };
  }

  // Step 2: Try Geolocation with mobile-optimized options (zero external IP lookups)
  return new Promise((resolve) => {
    let resolved = false;

    const safetyTimer = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        resolve(getOfflineLocationFallback());
      }
    }, 8500);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        if (resolved) return;
        resolved = true;
        clearTimeout(safetyTimer);

        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        const nearestOdisha = findNearestOdishaCity(lat, lon);
        const odishaDistKm = calculateHaversineDistanceKm(lat, lon, nearestOdisha.lat, nearestOdisha.lon);

        let nameOr = nearestOdisha.nameOr.split(' (')[0].split(',')[0].trim();
        let nameHi = nearestOdisha.nameHi.split(' (')[0].split(',')[0].trim();
        let nameEn = nearestOdisha.nameEn.split(' (')[0].split(',')[0].trim();
        let regionOr = nearestOdisha.districtOr;
        let stateEn = nearestOdisha.stateEn || 'Odisha';
        let distKm = Math.round(odishaDistKm);

        try {
          const pan = await findNearestPanIndiaLocationAsync(lat, lon);
          if (pan.distanceKm < odishaDistKm - 2 || odishaDistKm > 25) {
            nameOr = pan.place.name.or;
            nameHi = pan.place.name.hi;
            nameEn = pan.place.name.en;
            regionOr = pan.place.district?.or || pan.place.state.or;
            stateEn = pan.place.state.en || stateEn;
            distKm = Math.round(pan.distanceKm);
          }
        } catch {
          /* keep nearestOdisha fallback */
        }

        const gpsCity: OdishaCityLocation = {
          id: `gps_live_${Math.round(lat * 100)}_${Math.round(lon * 100)}`,
          nameOr: `${nameOr} (${regionOr})`,
          nameHi: `${nameHi} (लाइव जीपीएस)`,
          nameEn: `${nameEn} (Live GPS)`,
          lat: parseFloat(lat.toFixed(4)),
          lon: parseFloat(lon.toFixed(4)),
          districtOr: regionOr,
          stateEn
        };

        saveUserLocation(gpsCity);

        resolve({
          success: true,
          location: gpsCity,
          isExactGps: true,
          message: {
            or: `✅ GPS ସଫଳ! ଆପଣଙ୍କ ସ୍ଥାନ ${gpsCity.nameOr} (${gpsCity.lat}°N, ${gpsCity.lon}°E) ନିର୍ଦ୍ଧାରିତ ହେଲା।`,
            hi: `✅ जीपीएस सफल! आपका स्थान ${gpsCity.nameHi} निर्धारित हुआ।`,
            en: `✅ GPS locked! Coordinates: ${gpsCity.lat}°N, ${gpsCity.lon}°E (${distKm} km from ${nameEn})`
          }
        });
      },
      () => {
        if (resolved) return;
        resolved = true;
        clearTimeout(safetyTimer);
        resolve(getOfflineLocationFallback());
      },
      {
        enableHighAccuracy: false, // false = much faster on mobile, doesn't wait for cold satellite lock
        timeout: 7000,
        maximumAge: 300000 // Cache for 5 mins
      }
    );
  });
}

/**
 * 100% Offline location fallback when device GPS is denied or unavailable
 */
function getOfflineLocationFallback(): {
  success: boolean;
  location: OdishaCityLocation;
  isExactGps: boolean;
  message: { or: string; hi: string; en: string };
} {
  const saved = getSavedUserLocation();
  if (saved) {
    return {
      success: true,
      location: saved,
      isExactGps: false,
      message: {
        or: `ପୂର୍ବରୁ ସଂରକ୍ଷିତ ସ୍ଥାନ: ${saved.nameOr}`,
        hi: `पूर्व संचित स्थान: ${saved.nameHi}`,
        en: `Loaded saved location: ${saved.nameEn}`
      }
    };
  }

  const fallback = ALL_30_ODISHA_DISTRICTS[0]; // Puri
  return {
    success: false,
    location: fallback,
    isExactGps: false,
    message: {
      or: 'GPS ଅନୁମତି ମିଳିଲାନାହିଁ। ଶ୍ରୀକ୍ଷେତ୍ର ପୁରୀ ମାନକ ସ୍ଥିର କରାଗଲା।',
      hi: 'GPS अनुमति नहीं मिली। श्रीक्षेत्र पुरी डिफ़ॉल्ट रखा गया।',
      en: 'GPS unavailable. Defaulting to Srikshetra Puri.'
    }
  };
}
