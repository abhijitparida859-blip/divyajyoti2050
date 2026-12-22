import { INDIAN_CITIES } from './cities_db';
import {
  findNearestPanIndiaLocationAsync,
  searchPanIndiaOfflineAsync,
} from '../geo/indiaOfflineSearch';

export interface PlaceLocation {
  id: string;
  name: {
    en: string;
    hi: string;
    or: string;
  };
  district?: {
    en: string;
    hi: string;
    or: string;
  };
  state: {
    en: string;
    hi: string;
    or: string;
  };
  latitude: number;
  longitude: number;
  timezone: number; // 5.5 for IST
  /** IANA zone for a birth outside India (summer time is read from it for the birth date). */
  tzName?: string;
  /** Mumbai / Kolkata births of the old city-clock years: the clock the time was written in. */
  birthClock?: 'local' | 'ist';
  pincode?: string;
}

export const ODISHA_COMPREHENSIVE_LOCATIONS: PlaceLocation[] = [
  // --- 30 DISTRICT HEADQUARTERS & MAJOR CITIES ---
  { id: 'bhubaneswar', name: { en: 'Bhubaneswar', hi: 'भुवनेश्वर', or: 'ଭୁବନେଶ୍ୱର' }, district: { en: 'Khordha', hi: 'खोर्धा', or: 'ଖୋର୍ଦ୍ଧା' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.2961, longitude: 85.8245, timezone: 5.5, pincode: '751001' },
  { id: 'puri', name: { en: 'Puri (Shri Kshetra)', hi: 'पुरी (श्रीक्षेत्र)', or: 'ପୁରୀ (ଶ୍ରୀକ୍ଷେତ୍ର)' }, district: { en: 'Puri', hi: 'पुरी', or: 'ପୁରୀ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 19.8135, longitude: 85.8312, timezone: 5.5, pincode: '752001' },
  { id: 'cuttack', name: { en: 'Cuttack', hi: 'कटक', or: 'କଟକ' }, district: { en: 'Cuttack', hi: 'कटक', or: 'କଟକ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.4625, longitude: 85.8828, timezone: 5.5, pincode: '753001' },
  { id: 'raghunathpur', name: { en: 'Raghunathpur', hi: 'रघुनाथपुर', or: 'ରଘୁନାଥପୁର' }, district: { en: 'Jagatsinghpur', hi: 'जगतसिंहपुर', or: 'ଜଗତସିଂହପୁର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.3514, longitude: 86.1507, timezone: 5.5, pincode: '754132' },
  { id: 'jagatsinghpur', name: { en: 'Jagatsinghpur', hi: 'जगतसिंहपुर', or: 'ଜଗତସିଂହପୁର' }, district: { en: 'Jagatsinghpur', hi: 'जगतसिंहपुर', or: 'ଜଗତସିଂହପୁର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.2644, longitude: 86.1717, timezone: 5.5, pincode: '754103' },
  { id: 'paradeep', name: { en: 'Paradeep Port', hi: 'पारादीप', or: 'ପାରାଦୀପ' }, district: { en: 'Jagatsinghpur', hi: 'जगतसिंहपुर', or: 'ଜଗତସିଂହପୁର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.2974, longitude: 86.6695, timezone: 5.5, pincode: '754142' },
  { id: 'berhampur', name: { en: 'Berhampur (Brahmapur)', hi: 'बरहमपुर', or: 'ବ୍ରହ୍ମପୁର' }, district: { en: 'Ganjam', hi: 'गंजाम', or: 'ଗଞ୍ଜାମ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 19.3150, longitude: 84.7941, timezone: 5.5, pincode: '760001' },
  { id: 'sambalpur', name: { en: 'Sambalpur', hi: 'संबलपुर', or: 'ସମ୍ବଲପୁର' }, district: { en: 'Sambalpur', hi: 'संबलपुर', or: 'ସମ୍ବଲପୁର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 21.4669, longitude: 83.9812, timezone: 5.5, pincode: '768001' },
  { id: 'rourkela', name: { en: 'Rourkela', hi: 'राउरकेला', or: 'ରାଉରକେଲା' }, district: { en: 'Sundargarh', hi: 'सुंदरगढ़', or: 'ସୁନ୍ଦରଗଡ଼' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 22.2604, longitude: 84.8536, timezone: 5.5, pincode: '769001' },
  { id: 'balasore', name: { en: 'Balasore (Baleswar)', hi: 'बालेश्वर', or: 'ବାଲେଶ୍ୱର' }, district: { en: 'Balasore', hi: 'बालेश्वर', or: 'ବାଲେଶ୍ୱର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 21.4934, longitude: 86.9135, timezone: 5.5, pincode: '756001' },
  { id: 'bhadrak', name: { en: 'Bhadrak', hi: 'भद्रक', or: 'ଭଦ୍ରକ' }, district: { en: 'Bhadrak', hi: 'भद्रक', or: 'ଭଦ୍ରକ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 21.0574, longitude: 86.4959, timezone: 5.5, pincode: '756100' },
  { id: 'baripada', name: { en: 'Baripada', hi: 'बारीपदा', or: 'ବାରିପଦା' }, district: { en: 'Mayurbhanj', hi: 'मयूरभंज', or: 'ମୟୂରଭଞ୍ଜ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 21.9322, longitude: 86.7368, timezone: 5.5, pincode: '757001' },
  { id: 'jajpur_town', name: { en: 'Jajpur Town (Biraja Kshetra)', hi: 'जाजपुर', or: 'ଯାଜପୁର ଟାଉନ' }, district: { en: 'Jajpur', hi: 'जाजपुर', or: 'ଯାଜପୁର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.8527, longitude: 86.3364, timezone: 5.5, pincode: '755001' },
  { id: 'jajpur_road', name: { en: 'Jajpur Road (Vyasanagar)', hi: 'व्यास नगर', or: 'ଯାଜପୁର ରୋଡ୍ (ବ୍ୟାସନଗର)' }, district: { en: 'Jajpur', hi: 'जाजपुर', or: 'ଯାଜପୁର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.9500, longitude: 86.1333, timezone: 5.5, pincode: '755019' },
  { id: 'kendrapara', name: { en: 'Kendrapara (Tulasi Kshetra)', hi: 'केन्द्रापड़ा', or: 'କେନ୍ଦ୍ରାପଡ଼ା' }, district: { en: 'Kendrapara', hi: 'केन्द्रापड़ा', or: 'କେନ୍ଦ୍ରାପଡ଼ା' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.4988, longitude: 86.4230, timezone: 5.5, pincode: '754211' },
  { id: 'dhenkanal', name: { en: 'Dhenkanal', hi: 'ढेंकानाल', or: 'ଢେଙ୍କାନାଳ' }, district: { en: 'Dhenkanal', hi: 'ढेंकानाल', or: 'ଢେଙ୍କାନାଳ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.6667, longitude: 85.6000, timezone: 5.5, pincode: '759001' },
  { id: 'angul', name: { en: 'Angul', hi: 'अंगुल', or: 'ଅନୁଗୋଳ' }, district: { en: 'Angul', hi: 'अंगुल', or: 'ଅନୁଗୋଳ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.8406, longitude: 85.1017, timezone: 5.5, pincode: '759122' },
  { id: 'talcher', name: { en: 'Talcher', hi: 'तालचेर', or: 'ତାଳଚେର' }, district: { en: 'Angul', hi: 'अंगुल', or: 'ଅନୁଗୋଳ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.9500, longitude: 85.2300, timezone: 5.5, pincode: '759100' },
  { id: 'keonjhar', name: { en: 'Kendujhar (Keonjhar)', hi: 'केंदुझर', or: 'କେନ୍ଦୁଝର' }, district: { en: 'Kendujhar', hi: 'केंदुझर', or: 'କେନ୍ଦୁଝର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 21.6289, longitude: 85.5817, timezone: 5.5, pincode: '758001' },
  { id: 'barbil', name: { en: 'Barbil', hi: 'बड़बिल', or: 'ବଡ଼ବିଲ' }, district: { en: 'Kendujhar', hi: 'केंदुझर', or: 'କେନ୍ଦୁଝର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 22.1200, longitude: 85.4000, timezone: 5.5, pincode: '758035' },
  { id: 'jharsuguda', name: { en: 'Jharsuguda', hi: 'झारसुगुड़ा', or: 'ଝାରସୁଗୁଡ଼ା' }, district: { en: 'Jharsuguda', hi: 'झारसुगुड़ा', or: 'ଝାରସୁଗୁଡ଼ା' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 21.8554, longitude: 84.0062, timezone: 5.5, pincode: '768201' },
  { id: 'bargarh', name: { en: 'Bargarh', hi: 'बरगढ़', or: 'ବରଗଡ଼' }, district: { en: 'Bargarh', hi: 'बरगढ़', or: 'ବରଗଡ଼' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 21.3333, longitude: 83.6167, timezone: 5.5, pincode: '768028' },
  { id: 'sonepur', name: { en: 'Subarnapur (Sonepur)', hi: 'सोनपुर', or: 'ସୁବର୍ଣ୍ଣପୁର (ସୋନପୁର)' }, district: { en: 'Subarnapur', hi: 'सोनपुर', or: 'ସୁବର୍ଣ୍ଣପୁର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.8333, longitude: 83.9167, timezone: 5.5, pincode: '767017' },
  { id: 'balangir', name: { en: 'Balangir', hi: 'बलांगीर', or: 'ବଲାଙ୍ଗୀର' }, district: { en: 'Balangir', hi: 'बलांगीर', or: 'ବଲାଙ୍ଗୀର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.7107, longitude: 83.4862, timezone: 5.5, pincode: '767001' },
  { id: 'titilagarh', name: { en: 'Titilagarh', hi: 'टिटिलागढ़', or: 'ଟିଟିଲାଗଡ଼' }, district: { en: 'Balangir', hi: 'बलांगीर', or: 'ବଲାଙ୍ଗୀର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.3000, longitude: 83.1500, timezone: 5.5, pincode: '767033' },
  { id: 'nuapada', name: { en: 'Nuapada', hi: 'नुआपड़ा', or: 'ନୂଆପଡ଼ା' }, district: { en: 'Nuapada', hi: 'नुआपड़ा', or: 'ନୂଆପଡ଼ା' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.8333, longitude: 82.5500, timezone: 5.5, pincode: '766105' },
  { id: 'kalahandi', name: { en: 'Bhawanipatna', hi: 'भवानीपटना', or: 'ଭବାନୀପାଟଣା' }, district: { en: 'Kalahandi', hi: 'कालाहांडी', or: 'କଳାହାଣ୍ଡି' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 19.9000, longitude: 83.1667, timezone: 5.5, pincode: '766001' },
  { id: 'rayagada', name: { en: 'Rayagada', hi: 'रायगड़ा', or: 'ରାୟଗଡ଼ା' }, district: { en: 'Rayagada', hi: 'रायगड़ा', or: 'ରାୟଗଡ଼ା' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 19.1667, longitude: 83.4167, timezone: 5.5, pincode: '765001' },
  { id: 'gunupur', name: { en: 'Gunupur', hi: 'गुनुपुर', or: 'ଗୁଣୁପୁର' }, district: { en: 'Rayagada', hi: 'रायगड़ा', or: 'ରାୟଗଡ଼ା' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 19.0800, longitude: 83.8200, timezone: 5.5, pincode: '765022' },
  { id: 'koraput', name: { en: 'Koraput', hi: 'कोरापुट', or: 'କୋରାପୁଟ' }, district: { en: 'Koraput', hi: 'कोरापुट', or: 'କୋରାପୁଟ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 18.8135, longitude: 82.7123, timezone: 5.5, pincode: '764020' },
  { id: 'jeypore', name: { en: 'Jeypore', hi: 'जयपुर (ओडिशा)', or: 'ଜୟପୁର' }, district: { en: 'Koraput', hi: 'कोरापुट', or: 'କୋରାପୁଟ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 18.8500, longitude: 82.5667, timezone: 5.5, pincode: '764001' },
  { id: 'nabarangpur', name: { en: 'Nabarangpur', hi: 'नवरंगपुर', or: 'ନବରଙ୍ଗପୁର' }, district: { en: 'Nabarangpur', hi: 'नवरंगपुर', or: 'ନବରଙ୍ଗପୁର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 19.2333, longitude: 82.5500, timezone: 5.5, pincode: '764059' },
  { id: 'malkangiri', name: { en: 'Malkangiri', hi: 'मलकानगिरी', or: 'ମାଲକାନଗିରି' }, district: { en: 'Malkangiri', hi: 'मलकानगिरी', or: 'ମାଲକାନଗିରି' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 18.3500, longitude: 81.9000, timezone: 5.5, pincode: '764045' },
  { id: 'phulbani', name: { en: 'Phulbani', hi: 'फुलबनी', or: 'ଫୁଲବାଣୀ' }, district: { en: 'Kandhamal', hi: 'कंधमाल', or: 'କନ୍ଧମାଳ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.4700, longitude: 84.2300, timezone: 5.5, pincode: '762001' },
  { id: 'boudh', name: { en: 'Boudh (Boudh Rajpura)', hi: 'बौध', or: 'ବୌଦ୍ଧ' }, district: { en: 'Boudh', hi: 'बौध', or: 'ବୌଦ୍ଧ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.8400, longitude: 84.3200, timezone: 5.5, pincode: '762014' },
  { id: 'nayagarh', name: { en: 'Nayagarh', hi: 'नयागढ़', or: 'ନୟାଗଡ଼' }, district: { en: 'Nayagarh', hi: 'नयागढ़', or: 'ନୟାଗଡ଼' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.1300, longitude: 85.1000, timezone: 5.5, pincode: '752069' },
  { id: 'chhatrapur', name: { en: 'Chhatrapur', hi: 'छत्रपुर', or: 'ଛତ୍ରପୁର' }, district: { en: 'Ganjam', hi: 'गंजाम', or: 'ଗଞ୍ଜାମ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 19.3500, longitude: 84.9800, timezone: 5.5, pincode: '761020' },
  { id: 'paralakhemundi', name: { en: 'Paralakhemundi', hi: 'पारलाखेमुंडी', or: 'ପାରଳାଖେମୁଣ୍ଡି' }, district: { en: 'Gajapati', hi: 'गजपति', or: 'ଗଜପତି' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 18.7800, longitude: 84.0800, timezone: 5.5, pincode: '761200' },
  { id: 'deogarh', name: { en: 'Debagarh (Deogarh)', hi: 'देवगढ़', or: 'ଦେବଗଡ଼' }, district: { en: 'Deogarh', hi: 'देवगढ़', or: 'ଦେବଗଡ଼' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 21.5300, longitude: 84.7300, timezone: 5.5, pincode: '768108' },

  // --- ODISHA FAMOUS TOWNS, PILGRIMAGES & SUB-DIVISIONS ---
  { id: 'konark', name: { en: 'Konark (Sun Temple)', hi: 'कोणार्क', or: 'କୋଣାର୍କ (ଅର୍କ କ୍ଷେତ୍ର)' }, district: { en: 'Puri', hi: 'पुरी', or: 'ପୁରୀ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 19.8876, longitude: 86.0945, timezone: 5.5, pincode: '752111' },
  { id: 'pipili', name: { en: 'Pipili', hi: 'पिपिली', or: 'ପିପିଲି' }, district: { en: 'Puri', hi: 'पुरी', or: 'ପୁରୀ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.1167, longitude: 85.8333, timezone: 5.5, pincode: '752104' },
  { id: 'nimapara', name: { en: 'Nimapara', hi: 'निमापड़ा', or: 'ନିମାପଡ଼ା' }, district: { en: 'Puri', hi: 'पुरी', or: 'ପୁରୀ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.0667, longitude: 86.0167, timezone: 5.5, pincode: '752106' },
  { id: 'kakatpur', name: { en: 'Kakatpur (Maa Mangala)', hi: 'काकटपुर', or: 'କାକଟପୁର (ମା’ ମଙ୍ଗଳା)' }, district: { en: 'Puri', hi: 'पुरी', or: 'ପୁରୀ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.0167, longitude: 86.1833, timezone: 5.5, pincode: '752108' },
  { id: 'jatni', name: { en: 'Jatni (Khurda Road)', hi: 'जतनी', or: 'ଜଟଣୀ (ଖୋର୍ଦ୍ଧା ରୋଡ୍)' }, district: { en: 'Khordha', hi: 'खोर्धा', or: 'ଖୋର୍ଦ୍ଧା' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.1600, longitude: 85.7000, timezone: 5.5, pincode: '752050' },
  { id: 'khurda_town', name: { en: 'Khordha Town', hi: 'खोर्धा', or: 'ଖୋର୍ଦ୍ଧା ଟାଉନ' }, district: { en: 'Khordha', hi: 'खोर्धा', or: 'ଖୋର୍ଦ୍ଧା' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.1800, longitude: 85.6200, timezone: 5.5, pincode: '752055' },
  { id: 'banapur', name: { en: 'Banapur (Maa Bhagabati)', hi: 'बाणपुर', or: 'ବାଣପୁର' }, district: { en: 'Khordha', hi: 'खोर्धा', or: 'ଖୋର୍ଦ୍ଧା' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 19.7800, longitude: 85.1800, timezone: 5.5, pincode: '752031' },
  { id: 'chandikhol', name: { en: 'Chandikhol (Mahavinayak)', hi: 'चंडीखोल', or: 'ଚଣ୍ଡୀଖୋଲ' }, district: { en: 'Jajpur', hi: 'जाजपुर', or: 'ଯାଜପୁର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.7300, longitude: 86.1300, timezone: 5.5, pincode: '755044' },
  { id: 'pattamundai', name: { en: 'Pattamundai', hi: 'पट्टामुंडाई', or: 'ପଟ୍ଟାମୁଣ୍ଡାଇ' }, district: { en: 'Kendrapara', hi: 'केंद्रपड़ा', or: 'କେନ୍ଦ୍ରାପଡ଼ା' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.5700, longitude: 86.5700, timezone: 5.5, pincode: '754215' },
  { id: 'salipur', name: { en: 'Salipur', hi: 'सालीपुर', or: 'ସାଳେପୁର' }, district: { en: 'Cuttack', hi: 'कटक', or: 'କଟକ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.4784, longitude: 86.107, timezone: 5.5, pincode: '754202' },
  { id: 'athagarh', name: { en: 'Athagarh', hi: 'आठगढ़', or: 'ଆଠଗଡ଼' }, district: { en: 'Cuttack', hi: 'कटक', or: 'କଟକ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.5200, longitude: 85.6300, timezone: 5.5, pincode: '754029' },
  { id: 'banki', name: { en: 'Banki (Charchika)', hi: 'बांकी', or: 'ବାଙ୍କୀ (ମା’ ଚର୍ଚ୍ଚିକା)' }, district: { en: 'Cuttack', hi: 'कटक', or: 'କଟକ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.3700, longitude: 85.5300, timezone: 5.5, pincode: '754008' },
  { id: 'choudwar', name: { en: 'Choudwar', hi: 'चौद्वार', or: 'ଚୌଦ୍ୱାର' }, district: { en: 'Cuttack', hi: 'कटक', or: 'କଟକ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.5300, longitude: 85.9000, timezone: 5.5, pincode: '754025' },
  { id: 'jaleswar', name: { en: 'Jaleswar', hi: 'जलेश्वर', or: 'ଜଳେଶ୍ୱର' }, district: { en: 'Balasore', hi: 'बालेश्वर', or: 'ବାଲେଶ୍ୱର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 21.8000, longitude: 87.2000, timezone: 5.5, pincode: '756032' },
  { id: 'soro', name: { en: 'Soro', hi: 'सोरो', or: 'ସୋର' }, district: { en: 'Balasore', hi: 'बालेश्वर', or: 'ବାଲେଶ୍ୱର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 21.2800, longitude: 86.6800, timezone: 5.5, pincode: '756045' },
  { id: 'nilagiri', name: { en: 'Nilagiri', hi: 'नीलगिरि', or: 'ନୀଳଗିରି' }, district: { en: 'Balasore', hi: 'बालेश्वर', or: 'ବାଲେଶ୍ୱର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 21.4600, longitude: 86.7600, timezone: 5.5, pincode: '756040' },
  { id: 'dhamnagar', name: { en: 'Dhamnagar', hi: 'धामनगर', or: 'ଧାମନଗର' }, district: { en: 'Bhadrak', hi: 'भद्रक', or: 'ଭଦ୍ରକ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.9200, longitude: 86.4400, timezone: 5.5, pincode: '756117' },
  { id: 'basudevpur', name: { en: 'Basudevpur', hi: 'वासुदेवपुर', or: 'ବାସୁଦେବପୁର' }, district: { en: 'Bhadrak', hi: 'भद्रक', or: 'ଭଦ୍ରକ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 21.1400, longitude: 86.7500, timezone: 5.5, pincode: '756125' },
  { id: 'chandbali', name: { en: 'Chandbali', hi: 'चांदबाली', or: 'ଚାନ୍ଦବାଲି' }, district: { en: 'Bhadrak', hi: 'भद्रक', or: 'ଭଦ୍ରକ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.7800, longitude: 86.7400, timezone: 5.5, pincode: '756133' },
  { id: 'ghatagaon', name: { en: 'Ghatagaon (Maa Tarini)', hi: 'घटगांव', or: 'ଘଟଗାଁ (ମା’ ତାରିଣୀ)' }, district: { en: 'Kendujhar', hi: 'केंदुझर', or: 'କେନ୍ଦୁଝର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 21.3965, longitude: 85.8932, timezone: 5.5, pincode: '758027' },
  { id: 'anandapur', name: { en: 'Anandapur', hi: 'आनंदपुर', or: 'ଆନନ୍ଦପୁର' }, district: { en: 'Kendujhar', hi: 'केंदुझर', or: 'କେନ୍ଦୁଝର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 21.2200, longitude: 86.1200, timezone: 5.5, pincode: '758021' },
  { id: 'rairangpur', name: { en: 'Rairangpur', hi: 'रायरंगपुर', or: 'ରାଇରଙ୍ଗପୁର' }, district: { en: 'Mayurbhanj', hi: 'मयूरभंज', or: 'ମୟୂରଭଞ୍ଜ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 22.2700, longitude: 86.1800, timezone: 5.5, pincode: '757043' },
  { id: 'bhanjanagar', name: { en: 'Bhanjanagar (Kabi Samrat)', hi: 'भंजनगर', or: 'ଭଞ୍ଜନଗର' }, district: { en: 'Ganjam', hi: 'गंजाम', or: 'ଗଞ୍ଜାମ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 19.9300, longitude: 84.5800, timezone: 5.5, pincode: '761126' },
  { id: 'aska', name: { en: 'Aska (Sugar City)', hi: 'आस्का', or: 'ଆସିକା' }, district: { en: 'Ganjam', hi: 'गंजाम', or: 'ଗଞ୍ଜାମ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 19.6100, longitude: 84.6600, timezone: 5.5, pincode: '761110' },
  { id: 'burla', name: { en: 'Burla (Hirakud Dam)', hi: 'बुर्ला', or: 'ବୁର୍ଲା' }, district: { en: 'Sambalpur', hi: 'संबलपुर', or: 'ସମ୍ବଲପୁର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 21.5000, longitude: 83.8700, timezone: 5.5, pincode: '768017' },
  { id: 'daringbadi', name: { en: 'Daringbadi (Kashmir of Odisha)', hi: 'दारिंगबाड़ी', or: 'ଦାରିଙ୍ଗବାଡ଼ି' }, district: { en: 'Kandhamal', hi: 'कंधमाल', or: 'କନ୍ଧମାଳ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 19.9000, longitude: 84.1300, timezone: 5.5, pincode: '762104' },
  { id: 'sunabeda', name: { en: 'Sunabeda (HAL)', hi: 'सुनाबेड़ा', or: 'ସୁନାବେଡ଼ା' }, district: { en: 'Koraput', hi: 'कोरापुट', or: 'କୋରାପୁଟ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 18.7200, longitude: 82.8300, timezone: 5.5, pincode: '763002' },

  // --- MAJOR NATIONAL METROS & SPIRITUAL CENTRES ---
  { id: 'delhi', name: { en: 'New Delhi', hi: 'नई दिल्ली', or: 'ନୂଆଦିଲ୍ଲୀ' }, state: { en: 'Delhi', hi: 'दिल्ली', or: 'ଦିଲ୍ଲୀ' }, latitude: 28.6139, longitude: 77.2090, timezone: 5.5, pincode: '110001' },
  { id: 'kolkata', name: { en: 'Kolkata', hi: 'कोलकाता', or: 'କୋଲକାତା' }, state: { en: 'West Bengal', hi: 'पश्चिम बंगाल', or: 'ପଶ୍ଚିମବଙ୍ଗ' }, latitude: 22.5726, longitude: 88.3639, timezone: 5.5, pincode: '700001' },
  { id: 'mumbai', name: { en: 'Mumbai', hi: 'मुंबई', or: 'ମୁମ୍ବାଇ' }, state: { en: 'Maharashtra', hi: 'महाराष्ट्र', or: 'ମହାରାଷ୍ଟ୍ର' }, latitude: 19.0760, longitude: 72.8777, timezone: 5.5, pincode: '400001' },
  { id: 'bengaluru', name: { en: 'Bengaluru', hi: 'बेंगलुरु', or: 'ବେଙ୍ଗାଲୁରୁ' }, state: { en: 'Karnataka', hi: 'कर्नाटक', or: 'କର୍ଣ୍ଣାଟକ' }, latitude: 12.9716, longitude: 77.5946, timezone: 5.5, pincode: '560001' },
  { id: 'varanasi', name: { en: 'Varanasi (Kashi)', hi: 'वाराणसी (काशी)', or: 'ବାରଣାସୀ (କାଶୀ)' }, state: { en: 'Uttar Pradesh', hi: 'उत्तर प्रदेश', or: 'ଉତ୍ତରପ୍ରଦେଶ' }, latitude: 25.3176, longitude: 82.9739, timezone: 5.5, pincode: '221001' },
  { id: 'ayodhya', name: { en: 'Ayodhya Dham', hi: 'अयोध्या धाम', or: 'ଅଯୋଧ୍ୟା ଧାମ' }, state: { en: 'Uttar Pradesh', hi: 'उत्तर प्रदेश', or: 'ଉତ୍ତରପ୍ରଦେଶ' }, latitude: 26.7922, longitude: 82.1998, timezone: 5.5, pincode: '224123' },
  { id: 'haridwar', name: { en: 'Haridwar', hi: 'हरिद्वार', or: 'ହରିଦ୍ୱାର' }, state: { en: 'Uttarakhand', hi: 'उत्तराखंड', or: 'ଉତ୍ତରାଖଣ୍ଡ' }, latitude: 29.9457, longitude: 78.1642, timezone: 5.5, pincode: '249401' },

  // --- EXTENDED ODISHA BLOCKS, TAHASILS & MAJOR VILLAGES (ALL 30 DISTRICTS) ---
  // Jagatsinghpur
  { id: 'tirtol', name: { en: 'Tirtol', hi: 'तिर्तोल', or: 'ତିର୍ତ୍ତୋଲ' }, district: { en: 'Jagatsinghpur', hi: 'जगतसिंहपुर', or: 'ଜଗତସିଂହପୁର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.3125, longitude: 86.3422, timezone: 5.5, pincode: '754137' },
  { id: 'kujang', name: { en: 'Kujang', hi: 'कुजंग', or: 'କୁଜଙ୍ଗ' }, district: { en: 'Jagatsinghpur', hi: 'जगतसिंहपुर', or: 'ଜଗତସିଂହପୁର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.3175, longitude: 86.5444, timezone: 5.5, pincode: '754141' },
  { id: 'erasama', name: { en: 'Erasama', hi: 'एरासमा', or: 'ଏରସମା' }, district: { en: 'Jagatsinghpur', hi: 'जगतसिंहपुर', or: 'ଜଗତସିଂହପୁର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.1942, longitude: 86.4533, timezone: 5.5, pincode: '754139' },
  { id: 'balikuda', name: { en: 'Balikuda', hi: 'बालिकुदा', or: 'ବାଲିକୁଦା' }, district: { en: 'Jagatsinghpur', hi: 'जगतसिंहपुर', or: 'ଜଗତସିଂହପୁର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.1456, longitude: 86.2981, timezone: 5.5, pincode: '754108' },
  { id: 'naugaon', name: { en: 'Naugaon', hi: 'नौगांव', or: 'ନାଉଗାଁ' }, district: { en: 'Jagatsinghpur', hi: 'जगतसिंहपुर', or: 'ଜଗତସିଂହପୁର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.1304, longitude: 86.2106, timezone: 5.5, pincode: '754113' },
  { id: 'biridi', name: { en: 'Biridi', hi: 'बिरिड़ी', or: 'ବିରିଡ଼ି' }, district: { en: 'Jagatsinghpur', hi: 'जगतसिंहपुर', or: 'ଜଗତସିଂହପୁର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.3208, longitude: 86.0597, timezone: 5.5, pincode: '754111' },
  { id: 'rahama', name: { en: 'Rahama', hi: 'राहामा', or: 'ରାହାମା' }, district: { en: 'Jagatsinghpur', hi: 'जगतसिंहपुर', or: 'ଜଗତସିଂହପୁର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.3036, longitude: 86.396, timezone: 5.5, pincode: '754140' },
  { id: 'tarikund', name: { en: 'Tarikund', hi: 'तारिकुंद', or: 'ତାରିକୁନ୍ଦ' }, district: { en: 'Jagatsinghpur', hi: 'जगतसिंहपुर', or: 'ଜଗତସିଂହପୁର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.3055, longitude: 86.1279, timezone: 5.5, pincode: '754102' },
  { id: 'sarala_jhankad', name: { en: 'Jhankad (Maa Sarala)', hi: 'झंकड़ (माँ शारला)', or: 'ଝଙ୍କଡ଼ (ମା’ ଶାରଳା)' }, district: { en: 'Jagatsinghpur', hi: 'जगतसिंहपुर', or: 'ଜଗତସିଂହପୁର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.2526, longitude: 86.3252, timezone: 5.5, pincode: '754136' },
  { id: 'jaipur_jsp', name: { en: 'Jaipur (Raghunathpur)', hi: 'जयपुर (रघुनाथपुर)', or: 'ଜୟପୁର (ରଘୁନାଥପୁର)' }, district: { en: 'Jagatsinghpur', hi: 'जगतसिंहपुर', or: 'ଜଗତସିଂହପୁର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.3055, longitude: 86.2652, timezone: 5.5, pincode: '754132' },
  // Kendrapara
  { id: 'aul', name: { en: 'Aul (Ali)', hi: 'आल', or: 'ଆଳି' }, district: { en: 'Kendrapara', hi: 'केंद्रपड़ा', or: 'କେନ୍ଦ୍ରାପଡ଼ା' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.6697, longitude: 86.6472, timezone: 5.5, pincode: '754219' },
  { id: 'rajnagar', name: { en: 'Rajnagar', hi: 'राजनगर', or: 'ରାଜନଗର' }, district: { en: 'Kendrapara', hi: 'केंद्रपड़ा', or: 'କେନ୍ଦ୍ରାପଡ଼ା' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.6625, longitude: 86.7836, timezone: 5.5, pincode: '754225' },
  { id: 'rajkanika', name: { en: 'Rajkanika', hi: 'राजकनिका', or: 'ରାଜକନିକା' }, district: { en: 'Kendrapara', hi: 'केंद्रपड़ा', or: 'କେନ୍ଦ୍ରାପଡ଼ା' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.7311, longitude: 86.7278, timezone: 5.5, pincode: '754220' },
  { id: 'marshaghai', name: { en: 'Marshaghai', hi: 'मार्शाघाई', or: 'ମାର୍ଶାଘାଇ' }, district: { en: 'Kendrapara', hi: 'केंद्रपड़ा', or: 'କେନ୍ଦ୍ରାପଡ଼ା' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.4369, longitude: 86.4472, timezone: 5.5, pincode: '754213' },
  { id: 'mahakalapada', name: { en: 'Mahakalapada', hi: 'महाकालपड़ा', or: 'ମହାକାଳପଡ଼ା' }, district: { en: 'Kendrapara', hi: 'केंद्रपड़ा', or: 'କେନ୍ଦ୍ରାପଡ଼ା' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.4375, longitude: 86.5892, timezone: 5.5, pincode: '754224' },
  { id: 'derabish', name: { en: 'Derabish', hi: 'डेराबिश', or: 'ଡେରାବିଶ' }, district: { en: 'Kendrapara', hi: 'केंद्रपड़ा', or: 'କେନ୍ଦ୍ରାପଡ଼ା' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.5175, longitude: 86.3383, timezone: 5.5, pincode: '754289' },
  { id: 'garadpur', name: { en: 'Garadpur', hi: 'गरदपुर', or: 'ଗରଦପୁର' }, district: { en: 'Kendrapara', hi: 'केंद्रपड़ा', or: 'କେନ୍ଦ୍ରାପଡ଼ା' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.3886, longitude: 86.3411, timezone: 5.5, pincode: '754153' },
  // Cuttack
  { id: 'niali', name: { en: 'Niali (Madhava)', hi: 'नियाली', or: 'ନିଆଳି' }, district: { en: 'Cuttack', hi: 'कटक', or: 'କଟକ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.1408, longitude: 86.0669, timezone: 5.5, pincode: '754004' },
  { id: 'nischintakoili', name: { en: 'Nischintakoili', hi: 'निश्चिंतकोइली', or: 'ନିଶ୍ଚିନ୍ତକୋଇଲି' }, district: { en: 'Cuttack', hi: 'कटक', or: 'କଟକ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.478, longitude: 86.1841, timezone: 5.5, pincode: '754207' },
  { id: 'mahanga', name: { en: 'Mahanga', hi: 'माहांगा', or: 'ମାହାଙ୍ଗା' }, district: { en: 'Cuttack', hi: 'कटक', or: 'କଟକ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.5613, longitude: 86.1955, timezone: 5.5, pincode: '754206' },
  { id: 'kantapada', name: { en: 'Kantapada', hi: 'कंटापड़ा', or: 'କଣ୍ଟାପଡ଼ା' }, district: { en: 'Cuttack', hi: 'कटक', or: 'କଟକ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.2336, longitude: 86.0067, timezone: 5.5, pincode: '754003' },
  { id: 'tangi_ctc', name: { en: 'Tangi (Cuttack)', hi: 'टांगी (कटक)', or: 'ଟାଙ୍ଗୀ (କଟକ)' }, district: { en: 'Cuttack', hi: 'कटक', or: 'କଟକ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.5833, longitude: 85.9833, timezone: 5.5, pincode: '754022' },
  { id: 'baramba', name: { en: 'Baramba (Maa Bhattarika)', hi: 'बड़म्बा', or: 'ବଡ଼ମ୍ବା' }, district: { en: 'Cuttack', hi: 'कटक', or: 'କଟକ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.4150, longitude: 85.3517, timezone: 5.5, pincode: '754031' },
  { id: 'narasinghpur', name: { en: 'Narasinghpur', hi: 'नरसिंहपुर', or: 'ନରସିଂହପୁର' }, district: { en: 'Cuttack', hi: 'कटक', or: 'କଟକ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.4667, longitude: 85.0833, timezone: 5.5, pincode: '754032' },
  { id: 'tigiria', name: { en: 'Tigiria', hi: 'तिगिरिया', or: 'ତିଗିରିଆ' }, district: { en: 'Cuttack', hi: 'कटक', or: 'କଟକ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.4717, longitude: 85.5150, timezone: 5.5, pincode: '754030' },
  { id: 'kishannagar', name: { en: 'Kishannagar', hi: 'किशननगर', or: 'କିଶନନଗର' }, district: { en: 'Cuttack', hi: 'कटक', or: 'କଟକ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.4050, longitude: 86.1033, timezone: 5.5, pincode: '754131' },
  // Puri
  { id: 'gop', name: { en: 'Gop', hi: 'गोप', or: 'ଗୋପ' }, district: { en: 'Puri', hi: 'पुरी', or: 'ପୁରୀ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 19.9917, longitude: 86.0083, timezone: 5.5, pincode: '752110' },
  { id: 'astaranga', name: { en: 'Astaranga', hi: 'अस्तरंग', or: 'ଅସ୍ତରଙ୍ଗ' }, district: { en: 'Puri', hi: 'पुरी', or: 'ପୁରୀ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 19.9833, longitude: 86.2667, timezone: 5.5, pincode: '752109' },
  { id: 'satyabadi', name: { en: 'Satyabadi (Sakhigopal)', hi: 'साक्षीगोपाल', or: 'ସତ୍ୟବାଦୀ (ସାକ୍ଷୀଗୋପାଳ)' }, district: { en: 'Puri', hi: 'पुरी', or: 'ପୁରୀ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 19.9617, longitude: 85.8167, timezone: 5.5, pincode: '752014' },
  { id: 'brahmagiri', name: { en: 'Brahmagiri (Alarnath)', hi: 'ब्रह्मगिरि', or: 'ବ୍ରହ୍ମଗିରି (ଅଲାରନାଥ)' }, district: { en: 'Puri', hi: 'पुरी', or: 'ପୁରୀ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 19.7931, longitude: 85.6417, timezone: 5.5, pincode: '752011' },
  { id: 'delang', name: { en: 'Delang', hi: 'डेलांग', or: 'ଡେଲାଙ୍ଗ' }, district: { en: 'Puri', hi: 'पुरी', or: 'ପୁରୀ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.0683, longitude: 85.7517, timezone: 5.5, pincode: '752015' },
  { id: 'kanas', name: { en: 'Kanas', hi: 'कणास', or: 'କଣାସ' }, district: { en: 'Puri', hi: 'पुरी', or: 'ପୁରୀ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 19.9733, longitude: 85.6367, timezone: 5.5, pincode: '752017' },
  { id: 'krushnaprasad', name: { en: 'Krushnaprasad (Chilika)', hi: 'कृष्णप्रसाद', or: 'କୃଷ୍ଣପ୍ରସାଦ' }, district: { en: 'Puri', hi: 'पुरी', or: 'ପୁରୀ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 19.6717, longitude: 85.3717, timezone: 5.5, pincode: '752030' },
  // Khordha
  { id: 'balugaon', name: { en: 'Balugaon (Chilika)', hi: 'बालूगांव', or: 'ବାଲୁଗାଁ' }, district: { en: 'Khordha', hi: 'खोर्धा', or: 'ଖୋର୍ଦ୍ଧା' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 19.7492, longitude: 85.2094, timezone: 5.5, pincode: '752030' },
  { id: 'tangi_khordha', name: { en: 'Tangi (Khordha)', hi: 'टांगी (खोर्धा)', or: 'ଟାଙ୍ଗୀ (ଖୋର୍ଦ୍ଧା)' }, district: { en: 'Khordha', hi: 'खोर्धा', or: 'ଖୋର୍ଦ୍ଧା' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 19.9208, longitude: 85.3944, timezone: 5.5, pincode: '752023' },
  { id: 'begunia', name: { en: 'Begunia', hi: 'बेगुनिया', or: 'ବେଗୁନିଆ' }, district: { en: 'Khordha', hi: 'खोर्धा', or: 'ଖୋର୍ଦ୍ଧା' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.1972, longitude: 85.4483, timezone: 5.5, pincode: '752062' },
  { id: 'bolagarh', name: { en: 'Bolagarh', hi: 'बोलगढ़', or: 'ବୋଲଗଡ଼' }, district: { en: 'Khordha', hi: 'खोर्धा', or: 'ଖୋର୍ଦ୍ଧା' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.1750, longitude: 85.2883, timezone: 5.5, pincode: '752066' },
  { id: 'balianta', name: { en: 'Balianta', hi: 'बालिअंता', or: 'ବାଲିଅନ୍ତା' }, district: { en: 'Khordha', hi: 'खोर्धा', or: 'ଖୋର୍ଦ୍ଧା' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.2817, longitude: 85.9108, timezone: 5.5, pincode: '752101' },
  { id: 'balipatna', name: { en: 'Balipatna', hi: 'बालिपाटना', or: 'ବାଲିପାଟଣା' }, district: { en: 'Khordha', hi: 'खोर्धा', or: 'ଖୋର୍ଦ୍ଧା' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.2008, longitude: 85.9675, timezone: 5.5, pincode: '752102' },
  // Jajpur
  { id: 'dharmasala', name: { en: 'Dharmasala', hi: 'धर्मशाला', or: 'ଧର୍ମଶାଳା' }, district: { en: 'Jajpur', hi: 'जाजपुर', or: 'ଯାଜପୁର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.7783, longitude: 86.1433, timezone: 5.5, pincode: '755008' },
  { id: 'badachana', name: { en: 'Badachana', hi: 'बड़चणा', or: 'ବଡ଼ଚଣା' }, district: { en: 'Jajpur', hi: 'जाजपुर', or: 'ଯାଜପୁର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.6750, longitude: 86.1100, timezone: 5.5, pincode: '754296' },
  { id: 'binjharpur', name: { en: 'Binjharpur', hi: 'बिंझारपुर', or: 'ବିଞ୍ଝାରପୁର' }, district: { en: 'Jajpur', hi: 'जाजपुर', or: 'ଯାଜପୁର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.7450, longitude: 86.3800, timezone: 5.5, pincode: '755004' },
  { id: 'bari', name: { en: 'Bari', hi: 'बरी', or: 'ବରୀ' }, district: { en: 'Jajpur', hi: 'जाजपुर', or: 'ଯାଜପୁର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.6583, longitude: 86.3450, timezone: 5.5, pincode: '755003' },
  { id: 'korei', name: { en: 'Korei', hi: 'कोरेई', or: 'କୋରେଇ' }, district: { en: 'Jajpur', hi: 'जाजपुर', or: 'ଯାଜପୁର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.9233, longitude: 86.1700, timezone: 5.5, pincode: '755022' },
  { id: 'sukinda', name: { en: 'Sukinda', hi: 'सुकिंदा', or: 'ସୁକିନ୍ଦା' }, district: { en: 'Jajpur', hi: 'जाजपुर', or: 'ଯାଜପୁର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.9550, longitude: 85.9150, timezone: 5.5, pincode: '755018' },
  { id: 'rasulpur', name: { en: 'Rasulpur (Kuakhia)', hi: 'रसूलपुर', or: 'ରସୁଲପୁର' }, district: { en: 'Jajpur', hi: 'जाजपुर', or: 'ଯାଜପୁର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.7850, longitude: 86.1833, timezone: 5.5, pincode: '755009' },
  // Bhadrak & Balasore
  { id: 'bhandaripokhari', name: { en: 'Bhandaripokhari', hi: 'भंडारीपोखरी', or: 'ଭଣ୍ଡାରିପୋଖରୀ' }, district: { en: 'Bhadrak', hi: 'भद्रक', or: 'ଭଦ୍ରକ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.9617, longitude: 86.3700, timezone: 5.5, pincode: '756120' },
  { id: 'tihidi', name: { en: 'Tihidi', hi: 'तिहिड़ी', or: 'ତିହିଡ଼ି' }, district: { en: 'Bhadrak', hi: 'भद्रक', or: 'ଭଦ୍ରକ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.9850, longitude: 86.6517, timezone: 5.5, pincode: '756130' },
  { id: 'basta', name: { en: 'Basta', hi: 'बस्ता', or: 'ବସ୍ତା' }, district: { en: 'Balasore', hi: 'बालेश्वर', or: 'ବାଲେଶ୍ୱର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 21.6900, longitude: 87.0650, timezone: 5.5, pincode: '756029' },
  { id: 'bhograi', name: { en: 'Bhograi', hi: 'भोगराई', or: 'ଭୋଗରାଇ' }, district: { en: 'Balasore', hi: 'बालेश्वर', or: 'ବାଲେଶ୍ୱର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 21.6633, longitude: 87.3750, timezone: 5.5, pincode: '756038' },
  { id: 'baliapal', name: { en: 'Baliapal', hi: 'बालियापाल', or: 'ବାଲିଆପାଳ' }, district: { en: 'Balasore', hi: 'बालेश्वर', or: 'ବାଲେଶ୍ୱର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 21.6483, longitude: 87.2833, timezone: 5.5, pincode: '756026' },
  { id: 'remuna', name: { en: 'Remuna (Khirachora Gopinath)', hi: 'रेमुना', or: 'ରେମୁଣା' }, district: { en: 'Balasore', hi: 'बालेश्वर', or: 'ବାଲେଶ୍ୱର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 21.5333, longitude: 86.8733, timezone: 5.5, pincode: '756019' },
  { id: 'simulia', name: { en: 'Simulia', hi: 'सिमुलिया', or: 'ସିମୁଳିଆ' }, district: { en: 'Balasore', hi: 'बालेश्वर', or: 'ବାଲେଶ୍ୱର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 21.2250, longitude: 86.6200, timezone: 5.5, pincode: '756126' },
  // Ganjam & Nayagarh
  { id: 'hinjilicut', name: { en: 'Hinjilicut', hi: 'हिंजिलिकट', or: 'ହିଞ୍ଜିଳିକାଟୁ' }, district: { en: 'Ganjam', hi: 'गंजाम', or: 'ଗଞ୍ଜାମ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 19.4750, longitude: 84.7483, timezone: 5.5, pincode: '761102' },
  { id: 'gopalpur', name: { en: 'Gopalpur-on-Sea', hi: 'गोपालपुर', or: 'ଗୋପାଳପୁର' }, district: { en: 'Ganjam', hi: 'गंजाम', or: 'ଗଞ୍ଜାମ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 19.2647, longitude: 84.8620, timezone: 5.5, pincode: '761002' },
  { id: 'khallikote', name: { en: 'Khallikote', hi: 'खल्लिकोट', or: 'ଖଲ୍ଲିକୋଟ' }, district: { en: 'Ganjam', hi: 'गंजाम', or: 'ଗଞ୍ଜାମ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 19.6050, longitude: 85.0750, timezone: 5.5, pincode: '761030' },
  { id: 'rambha', name: { en: 'Rambha', hi: 'रम्भा', or: 'ରମ୍ଭା' }, district: { en: 'Ganjam', hi: 'गंजाम', or: 'ଗଞ୍ଜାମ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 19.5167, longitude: 85.1000, timezone: 5.5, pincode: '761028' },
  { id: 'polasara', name: { en: 'Polasara', hi: 'पोलसरा', or: 'ପୋଲସରା' }, district: { en: 'Ganjam', hi: 'गंजाम', or: 'ଗଞ୍ଜାମ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 19.7083, longitude: 84.8233, timezone: 5.5, pincode: '761105' },
  { id: 'digapahandi', name: { en: 'Digapahandi', hi: 'दिगपहंडी', or: 'ଦିଗପହଣ୍ଡି' }, district: { en: 'Ganjam', hi: 'गंजाम', or: 'ଗଞ୍ଜାମ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 19.3733, longitude: 84.5733, timezone: 5.5, pincode: '761012' },
  { id: 'ranpur', name: { en: 'Ranpur', hi: 'रणपुर', or: 'ରଣପୁର' }, district: { en: 'Nayagarh', hi: 'नयागढ़', or: 'ନୟାଗଡ଼' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.0667, longitude: 85.3333, timezone: 5.5, pincode: '752026' },
  { id: 'khandapada', name: { en: 'Khandapada (Kantilo Nilamadhav)', hi: 'खंडपड़ा (कंटिलो)', or: 'ଖଣ୍ଡପଡ଼ା (କଣ୍ଟିଲୋ)' }, district: { en: 'Nayagarh', hi: 'नयागढ़', or: 'ନୟାଗଡ଼' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.2667, longitude: 85.1750, timezone: 5.5, pincode: '752077' },
  { id: 'odagaon', name: { en: 'Odagaon (Raghunath Jew)', hi: 'ओड़गांव', or: 'ଓଡ଼ଗାଁ' }, district: { en: 'Nayagarh', hi: 'नयागढ़', or: 'ନୟାଗଡ଼' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.0250, longitude: 84.9917, timezone: 5.5, pincode: '752081' },
  { id: 'daspalla', name: { en: 'Daspalla', hi: 'दशपल्ला', or: 'ଦଶପଲ୍ଲା' }, district: { en: 'Nayagarh', hi: 'नयागढ़', or: 'ନୟାଗଡ଼' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.3267, longitude: 84.8483, timezone: 5.5, pincode: '752084' },
  // Dhenkanal, Angul, Mayurbhanj, Keonjhar, Western & Southern Odisha
  { id: 'kamakhyanagar', name: { en: 'Kamakhyanagar', hi: 'कामाख्यानगर', or: 'କାମାକ୍ଷାନଗର' }, district: { en: 'Dhenkanal', hi: 'ढेंकानाल', or: 'ଢେଙ୍କାନାଳ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.9333, longitude: 85.5500, timezone: 5.5, pincode: '759018' },
  { id: 'hindol', name: { en: 'Hindol', hi: 'हिंदोल', or: 'ହିନ୍ଦୋଳ' }, district: { en: 'Dhenkanal', hi: 'ढेंकानाल', or: 'ଢେଙ୍କାନାଳ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.6167, longitude: 85.2000, timezone: 5.5, pincode: '759022' },
  { id: 'bhuban', name: { en: 'Bhuban', hi: 'भुबन', or: 'ଭୁବନ' }, district: { en: 'Dhenkanal', hi: 'ढेंकानाल', or: 'ଢେଙ୍କାନାଳ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.8833, longitude: 85.8333, timezone: 5.5, pincode: '759017' },
  { id: 'athamallik', name: { en: 'Athamallik', hi: 'आठमल्लिक', or: 'ଆଠମଲ୍ଲିକ' }, district: { en: 'Angul', hi: 'अंगुल', or: 'ଅନୁଗୋଳ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.7250, longitude: 84.5333, timezone: 5.5, pincode: '759125' },
  { id: 'karanjia', name: { en: 'Karanjia', hi: 'करंजिया', or: 'କରଞ୍ଜିଆ' }, district: { en: 'Mayurbhanj', hi: 'मयूरभंज', or: 'ମୟୂରଭଞ୍ଜ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 21.7667, longitude: 85.9667, timezone: 5.5, pincode: '757037' },
  { id: 'udala', name: { en: 'Udala', hi: 'उदला', or: 'ଉଦଳା' }, district: { en: 'Mayurbhanj', hi: 'मयूरभंज', or: 'ମୟୂରଭଞ୍ଜ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 21.5733, longitude: 86.5650, timezone: 5.5, pincode: '757041' },
  { id: 'betnoti', name: { en: 'Betnoti', hi: 'बेतनटी', or: 'ବେତନଟୀ' }, district: { en: 'Mayurbhanj', hi: 'मयूरभंज', or: 'ମୟୂରଭଞ୍ଜ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 21.7300, longitude: 86.8450, timezone: 5.5, pincode: '757025' },
  { id: 'joda', name: { en: 'Joda', hi: 'जोड़ा', or: 'ଯୋଡ଼ା' }, district: { en: 'Kendujhar', hi: 'केंदुझर', or: 'କେନ୍ଦୁଝର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 22.0167, longitude: 85.4333, timezone: 5.5, pincode: '758034' },
  { id: 'champua', name: { en: 'Champua', hi: 'चंपुआ', or: 'ଚମ୍ପୁଆ' }, district: { en: 'Kendujhar', hi: 'केंदुझर', or: 'କେନ୍ଦୁଝର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 22.0667, longitude: 85.6667, timezone: 5.5, pincode: '758041' },
  { id: 'sundargarh_town', name: { en: 'Sundargarh Town', hi: 'सुंदरगढ़', or: 'ସୁନ୍ଦରଗଡ଼ ଟାଉନ' }, district: { en: 'Sundargarh', hi: 'सुंदरगढ़', or: 'ସୁନ୍ଦରଗଡ଼' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 22.1167, longitude: 84.0333, timezone: 5.5, pincode: '770001' },
  { id: 'rajgangpur', name: { en: 'Rajgangpur', hi: 'राजगांगपुर', or: 'ରାଜଗାଙ୍ଗପୁର' }, district: { en: 'Sundargarh', hi: 'सुंदरगढ़', or: 'ସୁନ୍ଦରଗଡ଼' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 22.1833, longitude: 84.5833, timezone: 5.5, pincode: '770017' },
  { id: 'brajarajnagar', name: { en: 'Brajarajnagar', hi: 'ब्रजराजनगर', or: 'ବ୍ରଜରାଜନଗର' }, district: { en: 'Jharsuguda', hi: 'झारसुगुड़ा', or: 'ଝାରସୁଗୁଡ଼ା' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 21.8167, longitude: 83.9167, timezone: 5.5, pincode: '768216' },
  { id: 'kuchinda', name: { en: 'Kuchinda', hi: 'कुचिंडा', or: 'କୁଚିଣ୍ଡା' }, district: { en: 'Sambalpur', hi: 'संबलपुर', or: 'ସମ୍ବଲପୁର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 21.7333, longitude: 84.3500, timezone: 5.5, pincode: '768222' },
  { id: 'padampur', name: { en: 'Padampur', hi: 'पदमपुर', or: 'ପଦ୍ମପୁର' }, district: { en: 'Bargarh', hi: 'बरगढ़', or: 'ବରଗଡ଼' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 21.0000, longitude: 83.0667, timezone: 5.5, pincode: '768036' },
  { id: 'barpali', name: { en: 'Barpali', hi: 'बरपाली', or: 'ବରପାଲି' }, district: { en: 'Bargarh', hi: 'बरगढ़', or: 'ବରଗଡ଼' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 21.1917, longitude: 83.5917, timezone: 5.5, pincode: '768029' },
  { id: 'patnagarh', name: { en: 'Patnagarh', hi: 'पाटणागढ़', or: 'ପାଟଣାଗଡ଼' }, district: { en: 'Balangir', hi: 'बलांगीर', or: 'ବଲାଙ୍ଗୀର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.7167, longitude: 83.1500, timezone: 5.5, pincode: '767025' },
  { id: 'kantabanji', name: { en: 'Kantabanji', hi: 'कांटाबांजी', or: 'କଣ୍ଟାବାଞ୍ଜି' }, district: { en: 'Balangir', hi: 'बलांगीर', or: 'ବଲାଙ୍ଗୀର' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.4833, longitude: 82.9167, timezone: 5.5, pincode: '767039' },
  { id: 'kesinga', name: { en: 'Kesinga', hi: 'केसिंगा', or: 'କେସିଙ୍ଗା' }, district: { en: 'Kalahandi', hi: 'कालाहांडी', or: 'କଳାହାଣ୍ଡି' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.2000, longitude: 83.2333, timezone: 5.5, pincode: '766012' },
  { id: 'junagarh', name: { en: 'Junagarh', hi: 'जूनागढ़ (ओडिशा)', or: 'ଜୁନାଗଡ଼' }, district: { en: 'Kalahandi', hi: 'कालाहांडी', or: 'କଳାହାଣ୍ଡି' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 19.8667, longitude: 82.9333, timezone: 5.5, pincode: '766014' },
  { id: 'baliguda', name: { en: 'Baliguda', hi: 'बालिगुड़ा', or: 'ବାଲିଗୁଡ଼ା' }, district: { en: 'Kandhamal', hi: 'कंधमाल', or: 'କନ୍ଧମାଳ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 20.1833, longitude: 83.9333, timezone: 5.5, pincode: '762103' },
  { id: 'semiliguda', name: { en: 'Semiliguda', hi: 'सेमिलिगुड़ा', or: 'ସେମିଳିଗୁଡ଼ା' }, district: { en: 'Koraput', hi: 'कोरापुट', or: 'କୋରାପୁଟ' }, state: { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' }, latitude: 18.7083, longitude: 82.8583, timezone: 5.5, pincode: '764036' },
  // --- MORE NATIONAL & GLOBAL HUBS ---
  { id: 'hyderabad', name: { en: 'Hyderabad', hi: 'हैदराबाद', or: 'ହାଇଦ୍ରାବାଦ' }, state: { en: 'Telangana', hi: 'तेलंगाना', or: 'ତେଲେଙ୍ଗାନା' }, latitude: 17.3850, longitude: 78.4867, timezone: 5.5, pincode: '500001' },
  { id: 'chennai', name: { en: 'Chennai', hi: 'चेन्नई', or: 'ଚେନ୍ନାଇ' }, state: { en: 'Tamil Nadu', hi: 'तमिलनाडु', or: 'ତାମିଲନାଡ଼ୁ' }, latitude: 13.0827, longitude: 80.2707, timezone: 5.5, pincode: '600001' },
  { id: 'pune', name: { en: 'Pune', hi: 'पुणे', or: 'ପୁଣେ' }, state: { en: 'Maharashtra', hi: 'महाराष्ट्र', or: 'ମହାରାଷ୍ଟ୍ର' }, latitude: 18.5204, longitude: 73.8567, timezone: 5.5, pincode: '411001' },
  { id: 'ahmedabad', name: { en: 'Ahmedabad', hi: 'अहमदाबाद', or: 'ଅହମ୍ମଦାବାଦ' }, state: { en: 'Gujarat', hi: 'गुजरात', or: 'ଗୁଜରାଟ' }, latitude: 23.0225, longitude: 72.5714, timezone: 5.5, pincode: '380001' },
  { id: 'surat', name: { en: 'Surat', hi: 'सूरत', or: 'ସୁରଟ' }, state: { en: 'Gujarat', hi: 'गुजरात', or: 'ଗୁଜରାଟ' }, latitude: 21.1702, longitude: 72.8311, timezone: 5.5, pincode: '395003' },
  { id: 'visakhapatnam', name: { en: 'Visakhapatnam (Vizag)', hi: 'विशाखापत्तनम', or: 'ବିଶାଖାପାଟଣା' }, state: { en: 'Andhra Pradesh', hi: 'आंध्र प्रदेश', or: 'ଆନ୍ଧ୍ରପ୍ରଦେଶ' }, latitude: 17.6868, longitude: 83.2185, timezone: 5.5, pincode: '530001' },
  { id: 'raipur', name: { en: 'Raipur', hi: 'रायपुर', or: 'ରାୟପୁର' }, state: { en: 'Chhattisgarh', hi: 'छत्तीसगढ़', or: 'ଛତିଶଗଡ଼' }, latitude: 21.2514, longitude: 81.6296, timezone: 5.5, pincode: '492001' },
  { id: 'ranchi', name: { en: 'Ranchi', hi: 'रांची', or: 'ରାଞ୍ଚି' }, state: { en: 'Jharkhand', hi: 'झारखंड', or: 'ଝାଡ଼ଖଣ୍ଡ' }, latitude: 23.3441, longitude: 85.3096, timezone: 5.5, pincode: '834001' },
  { id: 'jamshedpur', name: { en: 'Jamshedpur', hi: 'जमशेदपुर', or: 'ଜାମସେଦପୁର' }, state: { en: 'Jharkhand', hi: 'झारखंड', or: 'ଝାଡ଼ଖଣ୍ଡ' }, latitude: 22.8046, longitude: 86.2029, timezone: 5.5, pincode: '831001' },
  { id: 'patna', name: { en: 'Patna', hi: 'पटना', or: 'ପାଟନା' }, state: { en: 'Bihar', hi: 'बिहार', or: 'ବିହାର' }, latitude: 25.5941, longitude: 85.1376, timezone: 5.5, pincode: '800001' },
  { id: 'lucknow', name: { en: 'Lucknow', hi: 'लखनऊ', or: 'ଲକ୍ଷ୍ନୌ' }, state: { en: 'Uttar Pradesh', hi: 'उत्तर प्रदेश', or: 'ଉତ୍ତରପ୍ରଦେଶ' }, latitude: 26.8467, longitude: 80.9462, timezone: 5.5, pincode: '226001' },
  { id: 'jaipur', name: { en: 'Jaipur', hi: 'जयपुर', or: 'ଜୟପୁର (ରାଜସ୍ଥାନ)' }, state: { en: 'Rajasthan', hi: 'राजस्थान', or: 'ରାଜସ୍ଥାନ' }, latitude: 26.9124, longitude: 75.7873, timezone: 5.5, pincode: '302001' },
  { id: 'guwahati', name: { en: 'Guwahati', hi: 'गुवाहाटी', or: 'ଗୁଆହାଟୀ' }, state: { en: 'Assam', hi: 'असम', or: 'ଆସାମ' }, latitude: 26.1445, longitude: 91.7362, timezone: 5.5, pincode: '781001' },
  { id: 'tirupati', name: { en: 'Tirupati', hi: 'तिरुपति', or: 'ତିରୁପତି' }, state: { en: 'Andhra Pradesh', hi: 'आंध्र प्रदेश', or: 'ଆନ୍ଧ୍ରପ୍ରଦେଶ' }, latitude: 13.6288, longitude: 79.4192, timezone: 5.5, pincode: '517501' },
  { id: 'ujjain', name: { en: 'Ujjain (Mahakal)', hi: 'उज्जैन (महाकाल)', or: 'ଉଜ୍ଜୟିନୀ' }, state: { en: 'Madhya Pradesh', hi: 'मध्य प्रदेश', or: 'ମଧ୍ୟପ୍ରଦେଶ' }, latitude: 23.1765, longitude: 75.7885, timezone: 5.5, pincode: '456001' },
  { id: 'london', name: { en: 'London', hi: 'लंदन', or: 'ଲଣ୍ଡନ' }, state: { en: 'United Kingdom', hi: 'यूनाइटेड किंगडम', or: 'ଯୁକ୍ତରାଜ୍ୟ' }, latitude: 51.5074, longitude: -0.1278, timezone: 0.0, tzName: 'Europe/London' },
  { id: 'new_york', name: { en: 'New York', hi: 'न्यूयॉर्क', or: 'ନ୍ୟୁୟର୍କ' }, state: { en: 'USA', hi: 'अमेरिका', or: 'ଆମେରିକା' }, latitude: 40.7128, longitude: -74.0060, timezone: -5.0, tzName: 'America/New_York' },
  { id: 'dubai', name: { en: 'Dubai', hi: 'दुबई', or: 'ଦୁବାଇ' }, state: { en: 'UAE', hi: 'यूएई', or: 'ୟୁଏଇ' }, latitude: 25.2048, longitude: 55.2708, timezone: 4.0, tzName: 'Asia/Dubai' },
  { id: 'singapore', name: { en: 'Singapore', hi: 'सिंगापुर', or: 'ସିଙ୍ଗାପୁର' }, state: { en: 'Singapore', hi: 'सिंगापुर', or: 'ସିଙ୍ଗାପୁର' }, latitude: 1.3521, longitude: 103.8198, timezone: 8.0, tzName: 'Asia/Singapore' },
  { id: 'sydney', name: { en: 'Sydney', hi: 'सिडनी', or: 'ସିଡନୀ' }, state: { en: 'Australia', hi: 'ऑस्ट्रेलिया', or: 'ଅଷ୍ଟ୍ରେଲିଆ' }, latitude: -33.8688, longitude: 151.2093, timezone: 10.0, tzName: 'Australia/Sydney' },
  { id: 'toronto', name: { en: 'Toronto', hi: 'टोरंटो', or: 'ଟୋରଣ୍ଟୋ' }, state: { en: 'Canada', hi: 'कनाडा', or: 'କାନାଡ଼ା' }, latitude: 43.6532, longitude: -79.3832, timezone: -5.0, tzName: 'America/Toronto' }
];

const CUSTOM_LOCATIONS_STORAGE_KEY = 'divyajyoti_custom_locations_v1';

export function getSavedCustomLocations(): PlaceLocation[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(CUSTOM_LOCATIONS_STORAGE_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export function saveCustomLocation(loc: PlaceLocation): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const prev = getSavedCustomLocations().filter(
      x => x.id !== loc.id && x.name.en.toLowerCase() !== loc.name.en.toLowerCase()
    );
    window.localStorage.setItem(CUSTOM_LOCATIONS_STORAGE_KEY, JSON.stringify([loc, ...prev].slice(0, 40)));
  } catch {
    /* ignore storage quota errors */
  }
}

const EXTRA_OFFLINE_HUBS: PlaceLocation[] = [
  { id: 'kedarnath', name: { en: 'Kedarnath Dham', hi: 'केदारनाथ धाम', or: 'କେଦାରନାଥ ଧାମ' }, state: { en: 'Uttarakhand', hi: 'उत्तराखंड', or: 'ଉତ୍ତରାଖଣ୍ଡ' }, latitude: 30.7352, longitude: 79.0669, timezone: 5.5, pincode: '246445' },
  { id: 'rameswaram', name: { en: 'Rameswaram Dham', hi: 'रामेश्वरम धाम', or: 'ରାମେଶ୍ୱରମ ଧାମ' }, state: { en: 'Tamil Nadu', hi: 'तमिलनाडु', or: 'ତାମିଲନାଡୁ' }, latitude: 9.2881, longitude: 79.3174, timezone: 5.5, pincode: '623526' },
  { id: 'dwarka', name: { en: 'Dwarka Dham', hi: 'द्वारका धाम', or: 'ଦ୍ୱାରକା ଧାମ' }, state: { en: 'Gujarat', hi: 'गुजरात', or: 'ଗୁଜରାଟ' }, latitude: 22.2376, longitude: 68.9674, timezone: 5.5, pincode: '361335' },
  { id: 'somnath', name: { en: 'Somnath Jyotirlinga', hi: 'सोमनाथ ज्योतिर्लिंग', or: 'ସୋମନାଥ ଜ୍ୟୋତିର୍ଲିଙ୍ଗ' }, state: { en: 'Gujarat', hi: 'गुजरात', or: 'ଗୁଜରାଟ' }, latitude: 20.8880, longitude: 70.4012, timezone: 5.5, pincode: '362268' },
  { id: 'vrindavan', name: { en: 'Vrindavan Dham', hi: 'वृन्दावन धाम', or: 'ବୃନ୍ଦାବନ ଧାମ' }, state: { en: 'Uttar Pradesh', hi: 'उत्तर प्रदेश', or: 'ଉତ୍ତରପ୍ରଦେଶ' }, latitude: 27.5806, longitude: 77.7006, timezone: 5.5, pincode: '281121' },
  { id: 'kathmandu', name: { en: 'Kathmandu (Pashupatinath)', hi: 'काठमांडू (पशुपतिनाथ)', or: 'କାଠମାଣ୍ଡୁ (ପଶୁପତିନାଥ)' }, state: { en: 'Nepal', hi: 'नेपाल', or: 'ନେପାଳ' }, latitude: 27.7172, longitude: 85.3240, timezone: 5.75, tzName: 'Asia/Kathmandu' }
];

function buildOfflineLocationPool(): PlaceLocation[] {
  const custom = getSavedCustomLocations();
  const base = [...custom, ...ODISHA_COMPREHENSIVE_LOCATIONS];
  const seenIds = new Set(base.map(x => x.id.toLowerCase()));
  const seenNames = new Set(base.map(x => x.name.en.toLowerCase()));

  for (const c of INDIAN_CITIES) {
    const idLower = c.id.toLowerCase();
    const nameLower = c.name.en.toLowerCase();
    if (!seenIds.has(idLower) && !seenNames.has(nameLower)) {
      base.push({
        id: c.id,
        name: c.name,
        state: c.state,
        latitude: c.latitude,
        longitude: c.longitude,
        timezone: c.timezone
      });
      seenIds.add(idLower);
      seenNames.add(nameLower);
    }
  }

  for (const hub of EXTRA_OFFLINE_HUBS) {
    if (!seenIds.has(hub.id.toLowerCase())) {
      base.push(hub);
      seenIds.add(hub.id.toLowerCase());
    }
  }

  return base;
}

function scoreLocationMatch(loc: PlaceLocation, q: string, qAscii: string): number {
  const enLower = (loc.name.en || '').toLowerCase();
  const baseEn = enLower.split('(')[0].trim();
  const hasParen = enLower.includes('(');
  const exactPin = loc.pincode && (loc.pincode === q || loc.pincode === qAscii);
  if (exactPin) return 1000;
  if (baseEn === q || loc.name.hi === q || loc.name.or === q) {
    // Prefer canonical major cities (without parenthetical disambiguator like "Jaipur (Raghunathpur)") first
    return hasParen ? 820 : 950;
  }
  if (baseEn.startsWith(q) || loc.name.hi.startsWith(q) || loc.name.or.startsWith(q)) {
    return hasParen ? 700 : 780;
  }
  if (enLower.includes(q) || loc.name.hi.includes(q) || loc.name.or.includes(q)) return 600;
  if (loc.pincode && (loc.pincode.includes(q) || loc.pincode.includes(qAscii))) return 550;
  if (loc.district && (loc.district.en.toLowerCase().includes(q) || loc.district.hi.includes(q) || loc.district.or.includes(q))) return 420;
  if (loc.state && (loc.state.en.toLowerCase().includes(q) || loc.state.hi.includes(q) || loc.state.or.includes(q))) return 300;
  return 0;
}

export function searchLocalLocations(query: string): PlaceLocation[] {
  const pool = buildOfflineLocationPool();
  if (!query || query.trim().length === 0) return pool.slice(0, 20);
  const q = query.trim().toLowerCase();
  const qAscii = q
    .replace(/[୦-୯]/g, ch => String(ch.charCodeAt(0) - 0x0b66))
    .replace(/[०-९]/g, ch => String(ch.charCodeAt(0) - 0x0966));
  const scored: { loc: PlaceLocation; score: number }[] = [];
  for (const loc of pool) {
    const sc = scoreLocationMatch(loc, q, qAscii);
    if (sc > 0) scored.push({ loc, score: sc });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 25).map(x => x.loc);
}

const COUNTRY_STANDARD_TZ: Record<string, number> = {
  in: 5.5, lk: 5.5, np: 5.75, bd: 6.0, bt: 6.0, pk: 5.0, mm: 6.5,
  ae: 4.0, sa: 3.0, qa: 3.0, om: 4.0, kw: 3.0, bh: 3.0,
  sg: 8.0, my: 8.0, cn: 8.0, hk: 8.0, tw: 8.0, ph: 8.0,
  jp: 9.0, kr: 9.0, th: 7.0, vn: 7.0,
  gb: 0.0, ie: 0.0, pt: 0.0,
  de: 1.0, fr: 1.0, it: 1.0, es: 1.0, nl: 1.0, ch: 1.0, se: 1.0, no: 1.0,
  nz: 12.0, za: 2.0, eg: 2.0, il: 2.0, tr: 3.0
};

export function estimateTimezoneOffset(lon: number, countryCode?: string): number {
  const cc = (countryCode || '').toLowerCase();
  if (cc && COUNTRY_STANDARD_TZ[cc] !== undefined) {
    return COUNTRY_STANDARD_TZ[cc];
  }
  // Fallback for multi-timezone countries (US, CA, AU, RU, BR) or unspecified code
  return Math.round(lon / 15);
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Pure 100% offline reverse lookup finding the closest known location via Haversine distance.
 */
export function findNearestOfflineLocation(
  lat: number,
  lon: number
): { place: PlaceLocation; distanceKm: number } {
  const pool = buildOfflineLocationPool();
  let best = pool[0];
  let bestDist = Infinity;
  for (const loc of pool) {
    const d = haversineKm(lat, lon, loc.latitude, loc.longitude);
    if (d < bestDist) {
      bestDist = d;
      best = loc;
    }
  }
  return { place: best, distanceKm: bestDist };
}

function normalizeBaseLocationName(enName: string): string {
  return (enName || '').split('(')[0].trim().toLowerCase();
}

/**
 * Offline search for a birth place: the user's own saved places first, then the same search as the
 * place picker (every town, PIN and post-office village with its own point), then the short curated
 * list for what is left. `near` puts the nearer of equal names first.
 */
export async function searchAllIndiaLocationsAsync(
  query: string,
  limit = 60,
  near?: { lat: number; lon: number }
): Promise<PlaceLocation[]> {
  const syncHits = searchLocalLocations(query);
  const trimmed = (query || '').trim();
  if (trimmed.length < 2) return syncHits.slice(0, limit);

  // Loaded only here: placeSearch itself reads the offline index of this module's types.
  const { searchPlacesSmartAsync } = await import('../geo/placeSearch');
  const smart = (await searchPlacesSmartAsync(trimmed, limit, near)).hits.map((h) => h.place);
  const same = (a: PlaceLocation, b: PlaceLocation) =>
    normalizeBaseLocationName(a.name.en) === normalizeBaseLocationName(b.name.en) &&
    haversineKm(a.latitude, a.longitude, b.latitude, b.longitude) < 15;
  const savedIds = new Set(getSavedCustomLocations().map((l) => l.id));
  const merged: PlaceLocation[] = syncHits.filter((l) => savedIds.has(l.id));
  for (const p of smart) if (!merged.some((m) => same(m, p))) merged.push(p);
  const q = trimmed.toLowerCase();
  const rest = syncHits.filter((l) => !savedIds.has(l.id) && !merged.some((m) => same(m, l)));
  // A curated name that is exactly what was typed (Kedarnath Dham) must not sink below look-alikes.
  const exact = rest.filter((l) => scoreLocationMatch(l, q, q) >= 780);
  const hasExact = merged.some((m) => scoreLocationMatch(m, q, q) >= 780);
  const list = hasExact ? [...merged, ...rest] : [...exact, ...merged, ...rest.filter((l) => !exact.includes(l))];
  return list.slice(0, limit);
}

/**
 * Nearest place of a point, offline: the same answer as the top bar's GPS card. The short curated
 * list is only a fallback (it used to win within 2 km and named the wrong village).
 */
export async function findNearestAllIndiaLocationAsync(
  lat: number,
  lon: number
): Promise<{ place: PlaceLocation; distanceKm: number; outsideIndia?: boolean }> {
  try {
    return await findNearestPanIndiaLocationAsync(lat, lon);
  } catch {
    return findNearestOfflineLocation(lat, lon);
  }
}