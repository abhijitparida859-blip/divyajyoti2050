import type { PlaceLocation } from '../jataka/odisha_geography_db';
import { ODISHA_COMPREHENSIVE_LOCATIONS, estimateTimezoneOffset } from '../jataka/odisha_geography_db';
import { zoneOfWorldCity } from './worldZones';

export interface GeoTrilingualLabel {
  en: string;
  hi: string;
  or: string;
}

export interface IndiaDistrictCentroid {
  en: string;
  hi: string;
  or: string;
  stateEn: string;
  lat: number;
  lon: number;
}

export interface GeoCatalogMeta {
  totalPins: number;
  totalPostOffices: number;
  totalIndiaCities: number;
  totalDistricts: number;
  totalStates: number;
  totalWorldCities: number;
  source: string;
}

/**
 * Exact trilingual labels for all 36 Indian States & Union Territories + major world countries
 */
export const INDIA_STATE_I18N: Record<string, GeoTrilingualLabel> = {
  'Andaman and Nicobar Islands': { en: 'Andaman and Nicobar Islands', hi: 'अंडमान और निकोबार द्वीप समूह', or: 'ଆଣ୍ଡାମାନ ଓ ନିକୋବର ଦ୍ୱୀପପୁଞ୍ଜ' },
  'Andhra Pradesh': { en: 'Andhra Pradesh', hi: 'आंध्र प्रदेश', or: 'ଆନ୍ଧ୍ରପ୍ରଦେଶ' },
  'Arunachal Pradesh': { en: 'Arunachal Pradesh', hi: 'अरुणाचल प्रदेश', or: 'ଅରୁଣାଚଳ ପ୍ରଦେଶ' },
  'Assam': { en: 'Assam', hi: 'असम', or: 'ଆସାମ' },
  'Bihar': { en: 'Bihar', hi: 'बिहार', or: 'ବିହାର' },
  'Chandigarh': { en: 'Chandigarh', hi: 'चंडीगढ़', or: 'ଚଣ୍ଡିଗଡ଼' },
  'Chhattisgarh': { en: 'Chhattisgarh', hi: 'छत्तीसगढ़', or: 'ଛତିଶଗଡ଼' },
  'Dadra and Nagar Haveli and Daman and Diu': { en: 'Dadra and Nagar Haveli and Daman and Diu', hi: 'दादरा और नगर हवेली और दमन और दीव', or: 'ଦାଦ୍ରା ଓ ନଗର ହାବେଳୀ ଏବଂ ଦମନ ଓ ଦିଉ' },
  'Delhi': { en: 'Delhi', hi: 'दिल्ली', or: 'ଦିଲ୍ଲୀ' },
  'Goa': { en: 'Goa', hi: 'गोवा', or: 'ଗୋଆ' },
  'Gujarat': { en: 'Gujarat', hi: 'गुजरात', or: 'ଗୁଜରାଟ' },
  'Haryana': { en: 'Haryana', hi: 'हरियाणा', or: 'ହରିୟାଣା' },
  'Himachal Pradesh': { en: 'Himachal Pradesh', hi: 'हिमाचल प्रदेश', or: 'ହିମାଚଳ ପ୍ରଦେଶ' },
  'Jammu and Kashmir': { en: 'Jammu and Kashmir', hi: 'जम्मू और कश्मीर', or: 'ଜାମ୍ମୁ ଓ କାଶ୍ମୀର' },
  'Jharkhand': { en: 'Jharkhand', hi: 'झारखंड', or: 'ଝାଡ଼ଖଣ୍ଡ' },
  'Karnataka': { en: 'Karnataka', hi: 'कर्नाटक', or: 'କର୍ଣ୍ଣାଟକ' },
  'Kerala': { en: 'Kerala', hi: 'केरल', or: 'କେରଳ' },
  'Ladakh': { en: 'Ladakh', hi: 'लद्दाख', or: 'ଲଦାଖ' },
  'Lakshadweep': { en: 'Lakshadweep', hi: 'लक्षद्वीप', or: 'ଲାକ୍ଷାଦ୍ୱୀପ' },
  'Madhya Pradesh': { en: 'Madhya Pradesh', hi: 'मध्य प्रदेश', or: 'ମଧ୍ୟପ୍ରଦେଶ' },
  'Maharashtra': { en: 'Maharashtra', hi: 'महाराष्ट्र', or: 'ମହାରାଷ୍ଟ୍ର' },
  'Manipur': { en: 'Manipur', hi: 'मणिपुर', or: 'ମଣିପୁର' },
  'Meghalaya': { en: 'Meghalaya', hi: 'मेघालय', or: 'ମେଘାଳୟ' },
  'Mizoram': { en: 'Mizoram', hi: 'मिजोरम', or: 'ମିଜୋରାମ' },
  'Nagaland': { en: 'Nagaland', hi: 'नागालैंड', or: 'ନାଗାଲାଣ୍ଡ' },
  'Odisha': { en: 'Odisha', hi: 'ओडिशा', or: 'ଓଡ଼ିଶା' },
  'Puducherry': { en: 'Puducherry', hi: 'पुदुचेरी', or: 'ପୁଦୁଚେରୀ' },
  'Punjab': { en: 'Punjab', hi: 'पंजाब', or: 'ପଞ୍ଜାବ' },
  'Rajasthan': { en: 'Rajasthan', hi: 'राजस्थान', or: 'ରାଜସ୍ଥାନ' },
  'Sikkim': { en: 'Sikkim', hi: 'सिक्किम', or: 'ସିକ୍କିମ' },
  'Tamil Nadu': { en: 'Tamil Nadu', hi: 'तमिलनाडु', or: 'ତାମିଲନାଡ଼ୁ' },
  'Telangana': { en: 'Telangana', hi: 'तेलंगाना', or: 'ତେଲେଙ୍ଗାନା' },
  'Tripura': { en: 'Tripura', hi: 'त्रिपुरा', or: 'ତ୍ରିପୁରା' },
  'Uttar Pradesh': { en: 'Uttar Pradesh', hi: 'उत्तर प्रदेश', or: 'ଉତ୍ତରପ୍ରଦେଶ' },
  'Uttarakhand': { en: 'Uttarakhand', hi: 'उत्तराखंड', or: 'ଉତ୍ତରାଖଣ୍ଡ' },
  'West Bengal': { en: 'West Bengal', hi: 'पश्चिम बंगाल', or: 'ପଶ୍ଚିମବଙ୍ଗ' },
  // Global Diaspora Countries
  'United Kingdom': { en: 'United Kingdom', hi: 'यूनाइटेड किंगडम', or: 'ଯୁକ୍ତରାଜ୍ୟ' },
  'United States': { en: 'United States', hi: 'संयुक्त राज्य अमेरिका', or: 'ଯୁକ୍ତରାଷ୍ଟ୍ର ଆମେରିକା' },
  'Canada': { en: 'Canada', hi: 'कनाडा', or: 'କାନାଡ଼ା' },
  'Australia': { en: 'Australia', hi: 'ऑस्ट्रेलिया', or: 'ଅଷ୍ଟ୍ରେଲିଆ' },
  'United Arab Emirates': { en: 'United Arab Emirates', hi: 'संयुक्त अरब अमीरात', or: 'ସଂଯୁକ୍ତ ଆରବ ଏମିରେଟ୍ସ' },
  'Singapore': { en: 'Singapore', hi: 'सिंगापुर', or: 'ସିଙ୍ଗାପୁର' },
  'Nepal': { en: 'Nepal', hi: 'नेपाल', or: 'ନେପାଳ' },
  'Japan': { en: 'Japan', hi: 'जापान', or: 'ଜାପାନ' },
  'Germany': { en: 'Germany', hi: 'जर्मनी', or: 'ଜର୍ମାନୀ' },
  'France': { en: 'France', hi: 'फ्रांस', or: 'ଫ୍ରାନ୍ସ' },
  'Malaysia': { en: 'Malaysia', hi: 'मलेशिया', or: 'ମାଲେସିଆ' },
  'New Zealand': { en: 'New Zealand', hi: 'न्यूजीलैंड', or: 'ନ୍ୟୁଜିଲାଣ୍ଡ' },
  'Saudi Arabia': { en: 'Saudi Arabia', hi: 'सऊदी अरब', or: 'ସାଉଦି ଆରବ' },
  'Qatar': { en: 'Qatar', hi: 'कतर', or: 'କତାର' },
  'Oman': { en: 'Oman', hi: 'ओमान', or: 'ଓମାନ' },
  'Sri Lanka': { en: 'Sri Lanka', hi: 'श्रीलंका', or: 'ଶ୍ରୀଲଙ୍କା' },
  'Bangladesh': { en: 'Bangladesh', hi: 'बांग्लादेश', or: 'ବାଂଲାଦେଶ' },
};

const MAJOR_CITY_TRIPLES: readonly [string, string, string][] = [
  ['Patna', 'पटना', 'ପାଟନା'],
  ['Jaipur', 'जयपुर', 'ଜୟପୁର'],
  ['Lucknow', 'लखनऊ', 'ଲକ୍ଷ୍ନୌ'],
  ['New Delhi', 'नई दिल्ली', 'ନୂଆଦିଲ୍ଲୀ'],
  ['Delhi', 'दिल्ली', 'ଦିଲ୍ଲୀ'],
  ['Mumbai', 'मुंबई', 'ମୁମ୍ବାଇ'],
  ['Pune', 'पुणे', 'ପୁଣେ'],
  ['Varanasi', 'वाराणसी', 'ବାରଣାସୀ'],
  ['Ahmedabad', 'अहमदाबाद', 'ଅହମ୍ମଦାବାଦ'],
  ['Kolkata', 'कोलकाता', 'କୋଲକାତା'],
  ['Kolkatta', 'कोलकाता', 'କୋଲକାତା'],
  ['Bengaluru', 'बेंगलुरु', 'ବେଙ୍ଗାଲୁରୁ'],
  ['Bangalore', 'बेंगलुरु', 'ବେଙ୍ଗାଲୁରୁ'],
  ['Chennai', 'चेन्नई', 'ଚେନ୍ନାଇ'],
  ['Hyderabad', 'हैदराबाद', 'ହାଇଦ୍ରାବାଦ'],
  ['Surat', 'सूरत', 'ସୁରଟ'],
  ['Bhopal', 'भोपाल', 'ଭୋପାଳ'],
  ['Indore', 'इंदौर', 'ଇନ୍ଦୋର'],
  ['Chandigarh', 'चंडीगढ़', 'ଚଣ୍ଡିଗଡ଼'],
  ['Guwahati', 'गुवाहाटी', 'ଗୌହାଟୀ'],
  ['Ranchi', 'रांची', 'ରାଞ୍ଚି'],
  ['Raipur', 'रायपुर', 'ରାୟପୁର'],
  ['Kochi', 'कोच्चि', 'କୋଚି'],
  ['Thiruvananthapuram', 'तिरुवनंतपुरम', 'ତିରୁଅନନ୍ତପୁରମ'],
  ['Visakhapatnam', 'विशाखापट्टनम', 'ବିଶାଖାପାଟଣା'],
  ['Nagpur', 'नागपुर', 'ନାଗପୁର'],
  ['Ayodhya', 'अयोध्या', 'ଅଯୋଧ୍ୟା'],
  ['Agra', 'आगरा', 'ଆଗ୍ରା'],
  ['Amritsar', 'अमृतसर', 'ଅମୃତସର'],
  ['Kanpur', 'कानपुर', 'କାନପୁର'],
  ['Ujjain', 'उज्जैन', 'ଉଜ୍ଜୟିନୀ'],
  ['Haridwar', 'हरिद्वार', 'ହରିଦ୍ୱାର'],
  ['Puri', 'पुरी', 'ପୁରୀ'],
  ['Bhubaneswar', 'भुवनेश्वर', 'ଭୁବନେଶ୍ୱର'],
  ['Cuttack', 'कटक', 'କଟକ'],
  ['Sambalpur', 'संबलपुर', 'ସମ୍ବଲପୁର'],
  ['Rourkela', 'राउरकेला', 'ରାଉରକେଲା'],
  ['Leh', 'लेह', 'ଲେହ'],
  ['Srinagar', 'श्रीनगर', 'ଶ୍ରୀନଗର'],
  ['Gangtok', 'गंगटोक', 'ଗ୍ୟାଙ୍ଗଟକ୍'],
  ['Dehradun', 'देहरादून', 'ଦେହରାଦୁନ'],
  ['Shimla', 'शिमला', 'ଶିମଳା'],
  ['Panjim', 'पणजी', 'ପାଣାଜୀ'],
  ['Imphal', 'इम्फाल', 'ଇମ୍ଫାଲ'],
  ['Agartala', 'अगरतला', 'ଅଗରତଲା'],
  ['Port Blair', 'पोर्ट ब्लेयर', 'ପୋର୍ଟ ବ୍ଲେୟାର୍'],
  ['Prayagraj', 'प्रयागराज', 'ପ୍ରୟାଗରାଜ'],
  ['Madurai', 'मदुरै', 'ମଦୁରାଇ'],
  ['Mysuru', 'मैसूर', 'ମହୀଶୂର'],
  ['Coimbatore', 'कोयंबटूर', 'କୋଏମ୍ବାଟୁର'],
  ['Tirupati', 'तिरुपति', 'ତିରୁପତି'],
  ['Bodh Gaya', 'बोधगया', 'ବୋଧଗୟା'],
  ['Mathura', 'मथुरा', 'ମଥୁରା'],
  ['Vrindavan', 'वृन्दावन', 'ବୃନ୍ଦାବନ'],
  ['Nashik', 'नासिक', 'ନାସିକ'],
  ['Vadodara', 'वडोदरा', 'ବଦୋଦରା'],
  ['Vijayawada', 'विजयवाड़ा', 'ବିଜୟୱାଡ଼ା'],
  ['Jammu', 'जम्मू', 'ଜାମ୍ମୁ'],
  ['Ludhiana', 'लुधियाना', 'ଲୁଧିଆନା'],
  ['Shillong', 'शिलॉन्ग', 'ଶିଲଂ'],
  ['Aizawl', 'आइजोल', 'ଆଇଜଲ'],
  ['Kohima', 'कोहिमा', 'କୋହିମା'],
  ['Itanagar', 'ईटानगर', 'ଇଟାନଗର'],
  // Major Indian Tier-2, District & Pilgrimage Cities across all States/UTs
  ['Udaipur', 'उदयपुर', 'ଉଦୟପୁର'],
  ['Jodhpur', 'जोधपुर', 'ଯୋଧପୁର'],
  ['Kota', 'कोटा', 'କୋଟା'],
  ['Ajmer', 'अजमेर', 'ଅଜମେର'],
  ['Bikaner', 'बीकानेर', 'ବିକାନେର'],
  ['Jaisalmer', 'जैसलमेर', 'ଜୈସଲମେର'],
  ['Pushkar', 'पुष्कर', 'ପୁଷ୍କର'],
  ['Mount Abu', 'माउंट आबू', 'ମାଉଣ୍ଟ ଆବୁ'],
  ['Alwar', 'अलवर', 'ଅଲୱର'],
  ['Bhilwara', 'भीलवाड़ा', 'ଭୀଲୱାଡ଼ା'],
  ['Sikar', 'सीकर', 'ସୀକର'],
  ['Meerut', 'मेरठ', 'ମିରଟ'],
  ['Ghaziabad', 'गाज़ियाबाद', 'ଗାଜିଆବାଦ'],
  ['Noida', 'नोएडा', 'ନୋଏଡ଼ା'],
  ['Gorakhpur', 'गोरखपुर', 'ଗୋରଖପୁର'],
  ['Bareilly', 'बरेली', 'ବରେଲୀ'],
  ['Aligarh', 'अलीगढ़', 'ଅଲିଗଡ଼'],
  ['Moradabad', 'मुरादाबाद', 'ମୁରାଦାବାଦ'],
  ['Jhansi', 'झांसी', 'ଝାନ୍ସୀ'],
  ['Saharanpur', 'सहारनपुर', 'ସହାରନପୁର'],
  ['Gwalior', 'ग्वालियर', 'ଗ୍ୱାଲିଅର'],
  ['Jabalpur', 'जबलपुर', 'ଜବଲପୁର'],
  ['Rewa', 'रीवा', 'ରିୱା'],
  ['Satna', 'सतना', 'ସତନା'],
  ['Sagar', 'सागर', 'ସାଗର'],
  ['Ratlam', 'रतलाम', 'ରତଲାମ'],
  ['Thane', 'ठाणे', 'ଥାଣେ'],
  ['Navi Mumbai', 'नवी मुंबई', 'ନବୀ ମୁମ୍ବାଇ'],
  ['Kolhapur', 'कोल्हापुर', 'କୋଲ୍ହାପୁର'],
  ['Solapur', 'सोलापुर', 'ସୋଲାପୁର'],
  ['Amravati', 'अमरावती', 'ଅମରାବତୀ'],
  ['Nanded', 'नांदेड़', 'ନାନ୍ଦେଡ଼'],
  ['Akola', 'अकोला', 'ଅକୋଲା'],
  ['Latur', 'लातूर', 'ଲାତୁର'],
  ['Sangli', 'सांगली', 'ସାଙ୍ଗଲୀ'],
  ['Satara', 'सतारा', 'ସାତାରା'],
  ['Rajkot', 'राजकोट', 'ରାଜକୋଟ'],
  ['Bhavnagar', 'भावनगर', 'ଭାବନଗର'],
  ['Jamnagar', 'जामनगर', 'ଜାମନଗର'],
  ['Junagadh', 'जूनागढ़', 'ଜୁନାଗଡ଼'],
  ['Gandhinagar', 'गांधीनगर', 'ଗାନ୍ଧୀନଗର'],
  ['Anand', 'आनंद', 'ଆନନ୍ଦ'],
  ['Bharuch', 'भरूच', 'ଭରୁଚ'],
  ['Navsari', 'नवसारी', 'ନବସାରୀ'],
  ['Vapi', 'वापी', 'ବାପୀ'],
  ['Dwarka', 'द्वारका', 'ଦ୍ୱାରକା'],
  ['Somnath', 'सोमनाथ', 'ସୋମନାଥ'],
  ['Mangaluru', 'मंगलुरु', 'ମାଙ୍ଗାଲୁରୁ'],
  ['Mangalore', 'मंगलुरु', 'ମାଙ୍ଗାଲୁରୁ'],
  ['Hubballi', 'हुब्बल्ली', 'ହୁବ୍ବାଳୀ'],
  ['Belagavi', 'बेलगावी', 'ବେଳଗାଭୀ'],
  ['Kalaburagi', 'कलबुर्गी', 'କଲବୁର୍ଗୀ'],
  ['Davanagere', 'दावणगेरे', 'ଦାବଣଗେରେ'],
  ['Ballari', 'बल्लारी', 'ବଲ୍ଲାରୀ'],
  ['Shivamogga', 'शिवमोग्गा', 'ଶିବମୋଗ୍ଗା'],
  ['Tumakuru', 'तुमकुरु', 'ତୁମକୁରୁ'],
  ['Udupi', 'उडुपी', 'ଉଡ଼ୁପି'],
  ['Kozhikode', 'कोझिकोड', 'କୋଝିକୋଡ଼'],
  ['Thrissur', 'त्रिशूर', 'ତ୍ରିଶୂର'],
  ['Kollam', 'कोल्लम', 'କୋଲ୍ଲମ'],
  ['Kannur', 'कन्नूर', 'କନ୍ନୁର'],
  ['Alappuzha', 'अलप्पुझा', 'ଆଲପ୍ପୁଝା'],
  ['Palakkad', 'पलक्कड़', 'ପାଲକ୍କଡ଼'],
  ['Kottayam', 'कोट्टायम', 'କୋଟ୍ଟାୟମ'],
  ['Malappuram', 'मलप्पुरम', 'ମଲପ୍ପୁରମ'],
  ['Tiruchirappalli', 'तिरुचिरापल्ली', 'ତିରୁଚିରାପଲ୍ଲୀ'],
  ['Salem', 'सेलम', 'ସେଲମ'],
  ['Tirunelveli', 'तिरुनेलवेली', 'ତିରୁନେଲଭେଲୀ'],
  ['Tiruppur', 'तिरुपुर', 'ତିରୁପ୍ପୁର'],
  ['Vellore', 'वेल्लोर', 'ଭେଲ୍ଲୋର'],
  ['Erode', 'इरोड', 'ଇରୋଡ଼'],
  ['Thoothukudi', 'तूतुकुड़ी', 'ତୁତୁକୁଡ଼ି'],
  ['Thanjavur', 'तंजावुर', 'ତାଞ୍ଜାଭୁର'],
  ['Kanchipuram', 'कांचीपुरम', 'କାଞ୍ଚୀପୁରମ'],
  ['Rameswaram', 'रामेश्वरम', 'ରାମେଶ୍ୱରମ'],
  ['Kanyakumari', 'कन्याकुमारी', 'କନ୍ୟାକୁମାରୀ'],
  ['Warangal', 'वारंगल', 'ୱାରଙ୍ଗଲ'],
  ['Nizamabad', 'निजामाबाद', 'ନିଜାମାବାଦ'],
  ['Karimnagar', 'करीमनगर', 'କରୀମନଗର'],
  ['Khammam', 'खम्मम', 'ଖମ୍ମମ'],
  ['Guntur', 'गुंटूर', 'ଗୁଣ୍ଟୁର'],
  ['Nellore', 'नेल्लोर', 'ନେଲ୍ଲୋର'],
  ['Kurnool', 'कुरनूल', 'କୁର୍ନୁଲ'],
  ['Kakinada', 'काकीनाडा', 'କାକିନାଡ଼ା'],
  ['Rajahmundry', 'राजमुंदरी', 'ରାଜମୁନ୍ଦ୍ରୀ'],
  ['Kadapa', 'कडप्पा', 'କଡ଼ପା'],
  ['Anantapur', 'अनंतपुर', 'ଅନନ୍ତପୁର'],
  ['Siliguri', 'सिलीगुड़ी', 'ସିଲିଗୁଡ଼ି'],
  ['Durgapur', 'दुर्गापुर', 'ଦୁର୍ଗାପୁର'],
  ['Asansol', 'आसनसोल', 'ଆସାନସୋଲ'],
  ['Howrah', 'हावड़ा', 'ହାୱଡ଼ା'],
  ['Darjeeling', 'दार्जिलिंग', 'ଦାର୍ଜିଲିଂ'],
  ['Kharagpur', 'खड़गपुर', 'ଖଡ଼ଗପୁର'],
  ['Haldia', 'हल्दिया', 'ହଳଦିଆ'],
  ['Bardhaman', 'बर्धमान', 'ବର୍ଦ୍ଧମାନ'],
  ['Gaya', 'गया', 'ଗୟା'],
  ['Bhagalpur', 'भागलपुर', 'ଭାଗଲପୁର'],
  ['Muzaffarpur', 'मुजफ्फरपुर', 'ମୁଜଫ୍ଫରପୁର'],
  ['Darbhanga', 'दरभंगा', 'ଦରଭଙ୍ଗା'],
  ['Purnia', 'पूर्णिया', 'ପୂର୍ଣ୍ଣିଆ'],
  ['Dhanbad', 'धनबाद', 'ଧନବାଦ'],
  ['Bokaro', 'बोकारो', 'ବୋକାରୋ'],
  ['Jamshedpur', 'जमशेदपुर', 'ଜାମସେଦପୁର'],
  ['Deoghar', 'देवघर', 'ଦେଓଘର'],
  ['Hazaribagh', 'हजारीबाग', 'ହଜାରିବାଗ'],
  ['Bilaspur', 'बिलासपुर', 'ବିଳାସପୁର'],
  ['Durg', 'दुर्ग', 'ଦୁର୍ଗ'],
  ['Bhilai', 'भिलाई', 'ଭିଲାଇ'],
  ['Korba', 'कोरबा', 'କୋରବା'],
  ['Jagdalpur', 'जगदलपुर', 'ଜଗଦଲପୁର'],
  ['Jalandhar', 'जालंधर', 'ଜଳନ୍ଧର'],
  ['Patiala', 'पटियाला', 'ପଟିଆଲା'],
  ['Bathinda', 'बठिंडा', 'ବଠିଣ୍ଡା'],
  ['Pathankot', 'पठानकोट', 'ପଠାନକୋଟ'],
  ['Mohali', 'मोहाली', 'ମୋହାଲୀ'],
  ['Faridabad', 'फरीदाबाद', 'ଫରିଦାବାଦ'],
  ['Panipat', 'पानीपत', 'ପାନିପତ'],
  ['Ambala', 'अंबाला', 'ଅମ୍ବାଲା'],
  ['Rohtak', 'रोहतक', 'ରୋହତକ'],
  ['Hisar', 'हिसार', 'ହିସାର'],
  ['Karnal', 'करनाल', 'କର୍ଣ୍ଣାଲ'],
  ['Kurukshetra', 'कुरुक्षेत्र', 'କୁରୁକ୍ଷେତ୍ର'],
  ['Sonipat', 'सोनीपत', 'ସୋନିପତ'],
  ['Rishikesh', 'ऋषिकेश', 'ଋଷିକେଶ'],
  ['Nainital', 'नैनीताल', 'ନୈନିତାଲ'],
  ['Haldwani', 'हल्द्वानी', 'ହଳଦ୍ୱାନୀ'],
  ['Roorkee', 'रुड़की', 'ରୁଡ଼କୀ'],
  ['Almora', 'अल्मोड़ा', 'ଅଲମୋଡ଼ା'],
  ['Badrinath', 'बद्रीनाथ', 'ବଦ୍ରୀନାଥ'],
  ['Kedarnath', 'केदारनाथ', 'କେଦାରନାଥ'],
  ['Dharamshala', 'धर्मशाला', 'ଧର୍ମଶାଳା'],
  ['Manali', 'मनाली', 'ମନାଲୀ'],
  ['Kullu', 'कुल्लू', 'କୁଲ୍ଲୁ'],
  ['Solan', 'सोलन', 'ସୋଲାନ'],
  ['Mandi', 'मंडी', 'ମଣ୍ଡି'],
  ['Silchar', 'सिलचर', 'ସିଲଚର'],
  ['Dibrugarh', 'डिब्रूगढ़', 'ଡିବ୍ରୁଗଡ଼'],
  ['Jorhat', 'जोरहाट', 'ଜୋରହାଟ'],
  ['Tezpur', 'तेज़पुर', 'ତେଜପୁର'],
  ['Nagaon', 'नगांव', 'ନଗାଓଁ'],
  ['Tinsukia', 'तिनसुकिया', 'ତିନସୁକିଆ'],
  ['Margao', 'मडगांव', 'ମଡ଼ଗାଓଁ'],
  ['Vasco da Gama', 'वास्को द गामा', 'ଭାସ୍କୋ ଦା ଗାମା'],
  ['Mapusa', 'मापुसा', 'ମାପୁସା'],
  ['Dimapur', 'दीमापुर', 'ଦିମାପୁର'],
  ['Churachandpur', 'चुराचांदपुर', 'ଚୁରାଚାନ୍ଦପୁର'],
  ['Tura', 'तुरा', 'ତୁରା'],
  ['Lunglei', 'लुंगलेई', 'ଲୁଙ୍ଗଲେଇ'],
  ['Namchi', 'नामची', 'ନାମଚୀ'],
  ['Pasighat', 'पासीघाट', 'ପାସିଘାଟ'],
  ['Tawang', 'तवांग', 'ତୱାଙ୍ଗ'],
  ['Karaikal', 'कराईकल', 'କରାଇକଲ'],
  ['Yanam', 'यानम', 'ଯାନମ'],
  ['Mahe', 'माहे', 'ମାହେ'],
  ['Daman', 'दमन', 'ଦମନ'],
  ['Diu', 'दीव', 'ଦିଉ'],
  // Verified Odisha Towns, Blocks & Pilgrimage Centres
  ['Raghunathpur', 'रघुनाथपुर', 'ରଘୁନାଥପୁର'],
  ['Paradeep', 'पारादीप', 'ପାରାଦୀପ'],
  ['Paradeep Port', 'पारादीप पोर्ट', 'ପାରାଦୀପ ବନ୍ଦର'],
  ['Konark', 'कोणार्क', 'କୋଣାର୍କ'],
  ['Pipili', 'पिपिली', 'ପିପିଲି'],
  ['Nimapara', 'निमापड़ा', 'ନିମାପଡ଼ା'],
  ['Kakatpur', 'काकटपुर', 'କାକଟପୁର'],
  ['Jatni', 'जतनी', 'ଜଟଣୀ'],
  ['Banapur', 'बाणपुर', 'ବାଣପୁର'],
  ['Chandikhol', 'चंडीखोल', 'ଚଣ୍ଡୀଖୋଲ'],
  ['Pattamundai', 'पट्टामुंडाई', 'ପଟ୍ଟାମୁଣ୍ଡାଇ'],
  ['Salipur', 'सालीपुर', 'ସାଳେପୁର'],
  ['Athagarh', 'आठगढ़', 'ଆଠଗଡ଼'],
  ['Banki', 'बांकी', 'ବାଙ୍କୀ'],
  ['Choudwar', 'चौद्वार', 'ଚୌଦ୍ୱାର'],
  ['Jaleswar', 'जलेश्वर', 'ଜଳେଶ୍ୱର'],
  ['Soro', 'सोरो', 'ସୋର'],
  ['Nilagiri', 'नीलगिरि', 'ନୀଳଗିରି'],
  ['Dhamnagar', 'धामनगर', 'ଧାମନଗର'],
  ['Basudevpur', 'वासुदेवपुर', 'ବାସୁଦେବପୁର'],
  ['Chandbali', 'चांदबाली', 'ଚାନ୍ଦବାଲି'],
  ['Ghatagaon', 'घटगांव', 'ଘଟଗାଁ'],
  ['Anandapur', 'आनंदपुर', 'ଆନନ୍ଦପୁର'],
  ['Rairangpur', 'रायरंगपुर', 'ରାଇରଙ୍ଗପୁର'],
  ['Bhanjanagar', 'भंजनगर', 'ଭଞ୍ଜନଗର'],
  ['Aska', 'आस्का', 'ଆସିକା'],
  ['Burla', 'बुर्ला', 'ବୁର୍ଲା'],
  ['Daringbadi', 'दारिंगबाड़ी', 'ଦାରିଙ୍ଗବାଡ଼ି'],
  ['Sunabeda', 'सुनाबेड़ा', 'ସୁନାବେଡ଼ା'],
  ['Tirtol', 'तिर्तोल', 'ତିର୍ତ୍ତୋଲ'],
  ['Kujang', 'कुजंग', 'କୁଜଙ୍ଗ'],
  ['Erasama', 'एरासमा', 'ଏରସମା'],
  ['Balikuda', 'बालिकुदा', 'ବାଲିକୁଦା'],
  ['Naugaon', 'नौगांव', 'ନାଉଗାଁ'],
  ['Biridi', 'बिरिड़ी', 'ବିରିଡ଼ି'],
  ['Rahama', 'राहामा', 'ରାହାମା'],
  ['Tarikund', 'तारिकुंद', 'ତାରିକୁନ୍ଦ'],
  ['Jhankad', 'झंकड़', 'ଝଙ୍କଡ଼'],
  ['Talcher', 'तालचेर', 'ତାଳଚେର'],
  ['Barbil', 'बड़बिल', 'ବଡ଼ବିଲ'],
  ['Titilagarh', 'टिटिलागढ़', 'ଟିଟିଲାଗଡ଼'],
  ['Gunupur', 'गुनुपुर', 'ଗୁଣୁପୁର'],
  ['Chhatrapur', 'छत्रपुर', 'ଛତ୍ରପୁର'],
  ['Berhampur', 'बरहमपुर', 'ବ୍ରହ୍ମପୁର'],
  ['Brahmapur', 'ब्रह्मपुर', 'ବ୍ରହ୍ମପୁର'],
  ['Bhawanipatna', 'भवानीपटना', 'ଭବାନୀପାଟଣା'],
  ['Phulbani', 'फुलबनी', 'ଫୁଲବାଣୀ'],
  ['Jeypore', 'जयपुर (ओडिशा)', 'ଜୟପୁର'],
  ['Paralakhemundi', 'पारलाखेमुंडी', 'ପାରଳାଖେମୁଣ୍ଡି'],
  ['Khandapada', 'खंडपड़ा', 'ଖଣ୍ଡପଡ଼ା'],
  ['Odagaon', 'ओड़गांव', 'ଓଡ଼ଗାଁ'],
  ['Daspalla', 'दशपल्ला', 'ଦଶପଲ୍ଲା'],
  ['Ranpur', 'रणपुर', 'ରଣପୁର'],
  ['Kamakhyanagar', 'कामाख्यानगर', 'କାମାକ୍ଷାନଗର'],
  ['Hindol', 'हिंदोल', 'ହିନ୍ଦୋଳ'],
  ['Bhuban', 'भुबन', 'ଭୁବନ'],
  ['Athamallik', 'आठमल्लिक', 'ଆଠମଲ୍ଲିକ'],
  ['Karanjia', 'करंजिया', 'କରଞ୍ଜିଆ'],
  ['Udala', 'उदला', 'ଉଦଳା'],
  ['Betnoti', 'बेतनटी', 'ବେତନଟୀ'],
  ['Joda', 'जोड़ा', 'ଯୋଡ଼ା'],
  ['Champua', 'चंपुआ', 'ଚମ୍ପୁଆ'],
  ['Rajgangpur', 'राजगांगपुर', 'ରାଜଗାଙ୍ଗପୁର'],
  ['Brajarajnagar', 'ब्रजराजनगर', 'ବ୍ରଜରାଜନଗର'],
  ['Kuchinda', 'कुचिंडा', 'କୁଚିଣ୍ଡା'],
  ['Padampur', 'पदमपुर', 'ପଦ୍ମପୁର'],
  ['Barpali', 'बरपाली', 'ବରପାଲି'],
  ['Patnagarh', 'पाटणागढ़', 'ପାଟଣାଗଡ଼'],
  ['Kantabanji', 'कांटाबांजी', 'କଣ୍ଟାବାଞ୍ଜି'],
  ['Kesinga', 'केसिंगा', 'କେସିଙ୍ଗା'],
  ['Junagarh', 'जूनागढ़ (ओडिशा)', 'ଜୁନାଗଡ଼'],
  ['Baliguda', 'बालिगुड़ा', 'ବାଲିଗୁଡ଼ା'],
  ['Semiliguda', 'सेमिलिगुड़ा', 'ସେମିଳିଗୁଡ଼ା'],
  ['Hinjilicut', 'हिंजिलिकट', 'ହିଞ୍ଜିଳିକାଟୁ'],
  ['Gopalpur', 'गोपालपुर', 'ଗୋପାଳପୁର'],
  ['Khallikote', 'खल्लिकोट', 'ଖଲ୍ଲିକୋଟ'],
  ['Rambha', 'रम्भा', 'ରମ୍ଭା'],
  ['Polasara', 'पोलसरा', 'ପୋଲସରା'],
  ['Digapahandi', 'दिगपहंडी', 'ଦିଗପହଣ୍ଡି'],
  ['Niali', 'नियाली', 'ନିଆଳି'],
  ['Nischintakoili', 'निश्चिंतकोइली', 'ନିଶ୍ଚିନ୍ତକୋଇଲି'],
  ['Mahanga', 'माहांगा', 'ମାହାଙ୍ଗା'],
  ['Kantapada', 'कंटापड़ा', 'କଣ୍ଟାପଡ଼ା'],
  ['Baramba', 'बड़म्बा', 'ବଡ଼ମ୍ବା'],
  ['Narasinghpur', 'नरसिंहपुर', 'ନରସିଂହପୁର'],
  ['Tigiria', 'तिगिरिया', 'ତିଗିରିଆ'],
  ['Kishannagar', 'किशननगर', 'କିଶନନଗର'],
  ['Gop', 'गोप', 'ଗୋପ'],
  ['Astaranga', 'अस्तरंग', 'ଅସ୍ତରଙ୍ଗ'],
  ['Satyabadi', 'साक्षीगोपाल', 'ସତ୍ୟବାଦୀ'],
  ['Brahmagiri', 'ब्रह्मगिरि', 'ବ୍ରହ୍ମଗିରି'],
  ['Delang', 'डेलांग', 'ଡେଲାଙ୍ଗ'],
  ['Kanas', 'कणास', 'କଣାସ'],
  ['Krushnaprasad', 'कृष्णप्रसाद', 'କୃଷ୍ଣପ୍ରସାଦ'],
  ['Balugaon', 'बालूगांव', 'ବାଲୁଗାଁ'],
  ['Begunia', 'बेगुनिया', 'ବେଗୁନିଆ'],
  ['Bolagarh', 'बोलगढ़', 'ବୋଲଗଡ଼'],
  ['Balianta', 'बालिअंता', 'ବାଲିଅନ୍ତା'],
  ['Balipatna', 'बालिपाटना', 'ବାଲିପାଟଣା'],
  ['Dharmasala', 'धर्मशाला', 'ଧର୍ମଶାଳା'],
  ['Badachana', 'बड़चणा', 'ବଡ଼ଚଣା'],
  ['Binjharpur', 'बिंझारपुर', 'ବିଞ୍ଝାରପୁର'],
  ['Bari', 'बरी', 'ବରୀ'],
  ['Korei', 'कोरेई', 'କୋରେଇ'],
  ['Sukinda', 'सुकिंदा', 'ସୁକିନ୍ଦା'],
  ['Rasulpur', 'रसूलपुर', 'ରସୁଲପୁର'],
  ['Bhandaripokhari', 'भंडारीपोखरी', 'ଭଣ୍ଡାରିପୋଖରୀ'],
  ['Tihidi', 'तिहिड़ी', 'ତିହିଡ଼ି'],
  ['Basta', 'बस्ता', 'ବସ୍ତା'],
  ['Bhograi', 'भोगराई', 'ଭୋଗରାଇ'],
  ['Baliapal', 'बालियापाल', 'ବାଲିଆପାଳ'],
  ['Remuna', 'रेमुना', 'ରେମୁଣା'],
  ['Simulia', 'सिमुलिया', 'ସିମୁଳିଆ'],
  ['Aul', 'आल', 'ଆଳି'],
  ['Rajnagar', 'राजनगर', 'ରାଜନଗର'],
  ['Rajkanika', 'राजकनिका', 'ରାଜକନିକା'],
  ['Marshaghai', 'मार्शाघाई', 'ମାର୍ଶାଘାଇ'],
  ['Mahakalapada', 'महाकालपड़ा', 'ମହାକାଳପଡ଼ା'],
  ['Derabish', 'डेराबिश', 'ଡେରାବିଶ'],
  ['Garadpur', 'गरदपुर', 'ଗରଦପୁର'],
  ['Jagatsinghpur', 'जगतसिंहपुर', 'ଜଗତସିଂହପୁର'],
  ['Jagatsinghapur', 'जगतसिंहपुर', 'ଜଗତସିଂହପୁର'],
  ['Kendrapara', 'केन्द्रापड़ा', 'କେନ୍ଦ୍ରାପଡ଼ା'],
  ['Kendrapada', 'केन्द्रापड़ा', 'କେନ୍ଦ୍ରାପଡ଼ା'],
  ['Khordha', 'खोर्धा', 'ଖୋର୍ଦ୍ଧା'],
  ['Khurda', 'खोर्धा', 'ଖୋର୍ଦ୍ଧା'],
  // Global Diaspora Hubs
  ['Singapore', 'सिंगापुर', 'ସିଙ୍ଗାପୁର'],
  ['Abu Dhabi', 'अबू धाबी', 'ଆବୁ ଧାବୀ'],
  ['Sharjah', 'शारजाह', 'ଶାରଜା'],
  ['Doha', 'दोहा', 'ଦୋହା'],
  ['Muscat', 'मस्कट', 'ମସ୍କଟ'],
  ['Riyadh', 'रियाद', 'ରିୟାଦ'],
  ['Kuala Lumpur', 'कुआलालंपुर', 'କୁଆଲାଲମ୍ପୁର'],
  ['Bangkok', 'बैंकॉक', 'ବ୍ୟାଙ୍କକ୍'],
  ['Chicago', 'शिकागो', 'ସିକାଗୋ'],
  ['San Francisco', 'सैन फ्रांसिस्को', 'ସାନ୍ ଫ୍ରାନ୍ସିସ୍କୋ'],
  ['Los Angeles', 'लॉस एंजेलिस', 'ଲସ୍ ଏଞ୍ଜେଲସ୍'],
  ['Seattle', 'सिएटल', 'ସିଆଟଲ୍'],
  ['Houston', 'ह्यूस्टन', 'ହ୍ୟୁଷ୍ଟନ୍'],
  ['Dallas', 'डलास', 'ଡଲାସ୍'],
  ['Boston', 'बोस्टन', 'ବୋଷ୍ଟନ୍'],
  ['Washington', 'वाशिंगटन', 'ୱାଶିଂଟନ୍'],
  ['Vancouver', 'वैंकूवर', 'ଭାନକୁଭର'],
  ['Montreal', 'मॉन्ट्रियल', 'ମଣ୍ଟ୍ରିଅଲ'],
  ['Brisbane', 'ब्रिस्बेन', 'ବ୍ରିସବେନ୍'],
  ['Perth', 'पर्थ', 'ପର୍ଥ'],
  ['Auckland', 'ऑकलैंड', 'ଅକଲାଣ୍ଡ'],
  ['Paris', 'पेरिस', 'ପ୍ୟାରିସ୍'],
  ['Berlin', 'बर्लिन', 'ବର୍ଲିନ୍'],
  ['Frankfurt', 'फ्रैंकफर्ट', 'ଫ୍ରାଙ୍କଫର୍ଟ'],
  ['Munich', 'म्यूनिख', 'ମ୍ୟୁନିଖ୍'],
  ['Amsterdam', 'एम्स्टर्डम', 'ଆମଷ୍ଟରଡାମ୍'],
  ['Zurich', 'ज़्यूरिख', 'ଜୁରିକ୍'],
  ['Colombo', 'कोलंबो', 'କଲମ୍ବୋ'],
  ['Dhaka', 'ढाका', 'ଢାକା'],
  ['Hong Kong', 'हांगकांग', 'ହଂକଂ'],
  ['Seoul', 'सियोल', 'ସିଓଲ୍'],
  ['London', 'लंदन', 'ଲଣ୍ଡନ'],
  ['New York City', 'न्यूयॉर्क', 'ନ୍ୟୁୟର୍କ'],
  ['Dubai', 'दुबई', 'ଦୁବାଇ'],
  ['Sydney', 'सिडनी', 'ସିଡନୀ'],
  ['Melbourne', 'मेलबर्न', 'ମେଲବର୍ଣ୍ଣ'],
  ['Toronto', 'टोरंटो', 'ଟୋରୋଣ୍ଟୋ'],
  ['Tokyo', 'टोक्यो', 'ଟୋକିଓ'],
  ['Kathmandu', 'काठमांडू', 'କାଠମାଣ୍ଡୁ'],
];

const CANONICAL_I18N_LOWER = new Map<string, GeoTrilingualLabel>();
const REVERSE_INDIC_MAP = new Map<string, string>();

for (const label of Object.values(INDIA_STATE_I18N)) {
  CANONICAL_I18N_LOWER.set(label.en.toLowerCase(), label);
  REVERSE_INDIC_MAP.set(label.hi.toLowerCase(), label.en.toLowerCase());
  REVERSE_INDIC_MAP.set(label.or.toLowerCase(), label.en.toLowerCase());
}

for (const [en, hi, or] of MAJOR_CITY_TRIPLES) {
  const enLow = en.toLowerCase();
  CANONICAL_I18N_LOWER.set(enLow, { en, hi, or });
  if (!REVERSE_INDIC_MAP.has(hi.toLowerCase())) REVERSE_INDIC_MAP.set(hi.toLowerCase(), enLow);
  if (!REVERSE_INDIC_MAP.has(or.toLowerCase())) REVERSE_INDIC_MAP.set(or.toLowerCase(), enLow);
}

const CITY_SYNONYMS: Record<string, string[]> = {
  bangalore: ['bengaluru'],
  bengaluru: ['bangalore'],
  kolkata: ['kolkatta', 'calcutta'],
  kolkatta: ['kolkata'],
  calcutta: ['kolkata'],
  mumbai: ['bombay'],
  bombay: ['mumbai'],
  chennai: ['madras'],
  madras: ['chennai'],
  varanasi: ['banaras', 'benares', 'kashi'],
  banaras: ['varanasi'],
  puducherry: ['pondicherry'],
  pondicherry: ['puducherry'],
  odisha: ['orissa'],
  orissa: ['odisha'],
  kochi: ['cochin'],
  cochin: ['kochi'],
  thiruvananthapuram: ['trivandrum'],
  trivandrum: ['thiruvananthapuram'],
  vadodara: ['baroda'],
  baroda: ['vadodara'],
  mysuru: ['mysore'],
  mysore: ['mysuru'],
  mangaluru: ['mangalore'],
  mangalore: ['mangaluru'],
  gurugram: ['gurgaon'],
  gurgaon: ['gurugram'],
  prayagraj: ['allahabad'],
  allahabad: ['prayagraj'],
  panaji: ['panjim'],
  panjim: ['panaji'],
  'new york': ['new york city'],
};

export function getStateTrilingualLabelSync(stateEn: string): GeoTrilingualLabel {
  const clean = (stateEn || '').trim();
  if (!clean) return { en: '', hi: '', or: '' };
  if (INDIA_STATE_I18N[clean]) return INDIA_STATE_I18N[clean];
  const low = clean.toLowerCase();
  for (const label of Object.values(INDIA_STATE_I18N)) {
    if (label.en.toLowerCase() === low) return label;
  }
  return localizeGeoText(clean);
}

/**
 * Exact verified trilingual formatter (zero phonetic guesswork on rural post offices or unverified names).
 * Returns official verified HI/OR labels when known; otherwise returns clean official spelling verbatim.
 */
export function localizeGeoText(enText: string): GeoTrilingualLabel {
  const clean = (enText || '').trim();
  if (!clean) return { en: '', hi: '', or: '' };

  const canonicalHit = CANONICAL_I18N_LOWER.get(clean.toLowerCase());
  if (canonicalHit) return canonicalHit;

  // Handle verified compound "Base (Qualifier)" only if BOTH parts exist in verified dictionary
  const parenMatch = clean.match(/^(.+?)\s*\(([^)]+)\)$/);
  if (parenMatch) {
    const baseHit = CANONICAL_I18N_LOWER.get(parenMatch[1].trim().toLowerCase());
    const qualHit = CANONICAL_I18N_LOWER.get(parenMatch[2].trim().toLowerCase());
    if (baseHit && qualHit) {
      return {
        en: `${baseHit.en} (${qualHit.en})`,
        hi: `${baseHit.hi} (${qualHit.hi})`,
        or: `${baseHit.or} (${qualHit.or})`,
      };
    }
  }

  // Zero phonetic guesswork for unverified rural BO/SO villages & street names
  return { en: clean, hi: clean, or: clean };
}

export function normalizeGeoDigits(str: string): string {
  return str
    .replace(/[୦-୯]/g, ch => String(ch.charCodeAt(0) - 0x0b66))
    .replace(/[०-९]/g, ch => String(ch.charCodeAt(0) - 0x0966));
}

const DEVA_CONS: Record<string, string> = {
  'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'ङ': 'n',
  'च': 'ch', 'छ': 'chh', 'ज': 'j', 'झ': 'jh', 'ञ': 'n',
  'ट': 't', 'ठ': 'th', 'ड': 'd', 'ढ': 'dh', 'ण': 'n',
  'त': 't', 'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n',
  'प': 'p', 'फ': 'ph', 'ब': 'b', 'भ': 'bh', 'म': 'm',
  'य': 'y', 'र': 'r', 'ल': 'l', 'व': 'v',
  'श': 'sh', 'ष': 'sh', 'स': 's', 'ह': 'h',
  'ड़': 'r', 'ढ़': 'rh', 'फ़': 'f', 'ज़': 'z',
};
const DEVA_INDEP_VOW: Record<string, string> = {
  'अ': 'a', 'आ': 'a', 'इ': 'i', 'ई': 'i', 'उ': 'u', 'ऊ': 'u',
  'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au', 'ऋ': 'ri',
};
const DEVA_MATRA: Record<string, string> = {
  'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u',
  'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ृ': 'ri',
  'ं': 'n', 'ँ': 'n', 'ः': 'h',
};

const ODIA_CONS: Record<string, string> = {
  'କ': 'k', 'ଖ': 'kh', 'ଗ': 'g', 'ଘ': 'gh', 'ଙ': 'n',
  'ଚ': 'ch', 'ଛ': 'chh', 'ଜ': 'j', 'ଝ': 'jh', 'ଞ': 'n',
  'ଟ': 't', 'ଠ': 'th', 'ଡ': 'd', 'ଢ': 'dh', 'ଣ': 'n',
  'ତ': 't', 'ଥ': 'th', 'ଦ': 'd', 'ଧ': 'dh', 'ନ': 'n',
  'ପ': 'p', 'ଫ': 'ph', 'ବ': 'b', 'ଭ': 'bh', 'ମ': 'm',
  'ଯ': 'y', 'ୟ': 'y', 'ର': 'r', 'ଲ': 'l', 'ଳ': 'l', 'ୱ': 'w',
  'ଶ': 'sh', 'ଷ': 'sh', 'ସ': 's', 'ହ': 'h', 'ଡ଼': 'd', 'ଢ଼': 'dh',
};
const ODIA_INDEP_VOW: Record<string, string> = {
  'ଅ': 'a', 'ଆ': 'a', 'ଇ': 'i', 'ଈ': 'i', 'ଉ': 'u', 'ଊ': 'u',
  'ଏ': 'e', 'ଐ': 'ai', 'ଓ': 'o', 'ଔ': 'au', 'ଋ': 'ri',
};
const ODIA_MATRA: Record<string, string> = {
  'ା': 'a', 'ି': 'i', 'ୀ': 'i', 'ୁ': 'u', 'ୂ': 'u',
  'େ': 'e', 'ୈ': 'ai', 'ୋ': 'o', 'ୌ': 'au', 'ୃ': 'ri',
  'ଂ': 'n', 'ଁ': 'n', 'ଃ': 'h',
};

function indicScriptToLatin(text: string): string {
  const chars = Array.from(text);
  let out = '';
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (ch === '\u094d' || ch === '\u0b4d' || ch === '\u093c' || ch === '\u0b3c') continue;

    const cDeva = DEVA_CONS[ch];
    const cOdia = ODIA_CONS[ch];
    if (cDeva || cOdia) {
      out += cDeva || cOdia;
      const next = chars[i + 1];
      if (next && next !== '\u094d' && next !== '\u0b4d' && !DEVA_MATRA[next] && !ODIA_MATRA[next] && !/\s/.test(next)) {
        out += 'a';
      }
      continue;
    }

    if (DEVA_INDEP_VOW[ch]) {
      out += DEVA_INDEP_VOW[ch];
      continue;
    }
    if (ODIA_INDEP_VOW[ch]) {
      out += ODIA_INDEP_VOW[ch];
      continue;
    }
    if (DEVA_MATRA[ch]) {
      out += DEVA_MATRA[ch];
      continue;
    }
    if (ODIA_MATRA[ch]) {
      out += ODIA_MATRA[ch];
      continue;
    }
    out += ch;
  }
  return out.replace(/\s+/g, ' ').trim();
}

/**
 * Generates normalized Latin search tokens for English, Devanagari (Hindi), and Odia queries
 */
export function indicToLatinTokens(rawQuery: string): string[] {
  const trimmed = normalizeGeoDigits(rawQuery.trim());
  if (!trimmed) return [];
  const lower = trimmed.toLowerCase();
  const tokens = new Set<string>([lower]);

  if (REVERSE_INDIC_MAP.has(lower)) {
    tokens.add(REVERSE_INDIC_MAP.get(lower)!);
  }
  if (CITY_SYNONYMS[lower]) {
    for (const syn of CITY_SYNONYMS[lower]) tokens.add(syn);
  }

  // Has Devanagari or Odia script -> add phonetic Latin equivalent
  if (/[\u0900-\u097f\u0b00-\u0b7f]/.test(trimmed)) {
    const lat = indicScriptToLatin(trimmed).toLowerCase();
    if (lat) {
      tokens.add(lat);
      if (CITY_SYNONYMS[lat]) {
        for (const syn of CITY_SYNONYMS[lat]) tokens.add(syn);
      }
    }
  }

  return Array.from(tokens).filter(Boolean);
}

interface PinRecord {
  pin: string;
  main: string;
  mainLow: string;
  distIdx: number;
  stateIdx: number;
  lat: number;
  lon: number;
  aliasesRaw: string;
  aliasesLow: string;
}

interface CityRecord {
  name: string;
  nameLow: string;
  stateIdx: number;
  lat: number;
  lon: number;
  pop: number;
  /** Checked district of the town (townDistricts.ts); its state wins over GeoNames' own. */
  dist?: { stateEn: string; district: OfficialDistrictEntry };
}

import { getAllPinCentres, getPinOffices, isServiceOffice, nearestPostOffices, placeKey, voteDistrict, type NearOffice, type PinCentre, type PostOffice } from './postOffices';
import { TOWN_LABELS } from './townLabels';
import {
  ALL_OFFICIAL_DISTRICTS_FLAT,
  districtNearness,
  OFFICIAL_INDIA_DISTRICTS_BY_STATE,
  OFFICIAL_TOTAL_DISTRICTS,
  OFFICIAL_TOTAL_STATES,
  resolveCanonicalDistrictAndState,
  UNAMBIGUOUS_DISTRICT_LABELS,
  type FlatOfficialDistrictRecord,
  type OfficialDistrictEntry,
} from './indiaOfficialDistricts';

interface WorldRecord {
  name: string;
  nameLow: string;
  country: string;
  countryLow: string;
  lat: number;
  lon: number;
  tz: number;
}

interface IndiaOfflineIndex {
  meta: GeoCatalogMeta;
  states: readonly string[];
  statesLow: string[];
  districts: readonly string[];
  districtsLow: string[];
  pins: PinRecord[];
  pinMap: Map<string, PinRecord>;
  cities: CityRecord[];
  worlds: WorldRecord[];
  stateDistricts: Map<string, IndiaDistrictCentroid[]>;
  officialDistricts: readonly FlatOfficialDistrictRecord[];
  resolveDistrict: (
    rawDistEn: string,
    rawStateEn: string
  ) => { stateEn: string; district?: OfficialDistrictEntry };
}

let cachedIndexPromise: Promise<IndiaOfflineIndex> | null = null;

/**
 * Lazy-loads the GeoNames catalog + Verified Official 36-State / 778-District LGD dataset
 * via Vite code-split dynamic import (zero fetch(), Android WebView file:// safe)
 */
async function loadIndiaOfflineIndex(): Promise<IndiaOfflineIndex> {
  if (cachedIndexPromise) return cachedIndexPromise;

  cachedIndexPromise = (async () => {
    const [mod, townTable] = await Promise.all([import('./indiaOfflineCatalog'), import('./townDistricts')]);
    const official = {
      UNAMBIGUOUS_DISTRICT_LABELS,
      ALL_OFFICIAL_DISTRICTS_FLAT,
      OFFICIAL_INDIA_DISTRICTS_BY_STATE,
      OFFICIAL_TOTAL_STATES,
      OFFICIAL_TOTAL_DISTRICTS,
      resolveCanonicalDistrictAndState,
    };
    const states = mod.GEO_STATES;
    const statesLow = states.map(s => s.toLowerCase());
    const districts: string[] = [...mod.GEO_DISTRICTS];
    const districtsLow = districts.map(d => d.toLowerCase());

    const pins: PinRecord[] = [];
    const pinMap = new Map<string, PinRecord>();
    if (mod.GEO_INDIA_PINS) {
      const lines = mod.GEO_INDIA_PINS.split('\n');
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (!line) continue;
        const parts = line.split('|');
        if (parts.length < 6) continue;
        const pin = parts[0];
        const main = parts[1];
        const distIdx = parseInt(parts[2], 10);
        const stateIdx = parseInt(parts[3], 10);
        const lat = parseFloat(parts[4]);
        const lon = parseFloat(parts[5]);
        const aliasesRaw = parts[6] || '';
        const rec: PinRecord = {
          pin,
          main,
          mainLow: main.toLowerCase(),
          distIdx,
          stateIdx,
          lat,
          lon,
          aliasesRaw,
          aliasesLow: aliasesRaw.toLowerCase(),
        };
        pins.push(rec);
        pinMap.set(pin, rec);
      }
    }

    const cities: CityRecord[] = [];
    if (mod.GEO_INDIA_CITIES) {
      const lines = mod.GEO_INDIA_CITIES.split('\n').filter(Boolean);
      const townDists = townTable.TOWN_DISTRICTS.split(',');
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const parts = line.split('|');
        if (parts.length < 5) continue;
        const [dState, dName] = (townTable.TOWN_DISTRICT_KEYS[parseInt(townDists[i], 36)] || '').split('|');
        const checked = dName ? official.resolveCanonicalDistrictAndState(dName, dState) : undefined;
        const checkedState = checked?.district ? states.indexOf(checked.stateEn) : -1;
        cities.push({
          name: parts[0],
          nameLow: parts[0].toLowerCase(),
          stateIdx: checkedState >= 0 ? checkedState : parseInt(parts[1], 10),
          ...(checked?.district ? { dist: { stateEn: checked.stateEn, district: checked.district } } : {}),
          lat: parseFloat(parts[2]),
          lon: parseFloat(parts[3]),
          pop: parseInt(parts[4], 10) || 0,
        });
      }
    }

    const worlds: WorldRecord[] = [];
    if (mod.GEO_WORLD_CITIES) {
      const lines = mod.GEO_WORLD_CITIES.split('\n');
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (!line) continue;
        const parts = line.split('|');
        if (parts.length < 5) continue;
        worlds.push({
          name: parts[0],
          nameLow: parts[0].toLowerCase(),
          country: parts[1],
          countryLow: parts[1].toLowerCase(),
          lat: parseFloat(parts[2]),
          lon: parseFloat(parts[3]),
          tz: parseFloat(parts[4]),
        });
      }
    }

    // A headquarters town keeps its own name (Bhuj, not its district Kutch).
    for (const t of TOWN_LABELS) {
      for (const k of t.keys) if (!CANONICAL_I18N_LOWER.has(k)) CANONICAL_I18N_LOWER.set(k, { en: t.en, hi: t.hi, or: t.or });
      if (!REVERSE_INDIC_MAP.has(t.hi)) REVERSE_INDIC_MAP.set(t.hi, t.keys[0]);
      if (!REVERSE_INDIC_MAP.has(t.or)) REVERSE_INDIC_MAP.set(t.or, t.keys[0]);
    }
    // Register official district labels & unambiguous aliases so localizeGeoText & Indic search return 100% clean names
    for (const [aliasKey, dist] of official.UNAMBIGUOUS_DISTRICT_LABELS.entries()) {
      if (!CANONICAL_I18N_LOWER.has(aliasKey)) {
        CANONICAL_I18N_LOWER.set(aliasKey, { en: dist.en, hi: dist.hi, or: dist.or });
      }
    }
    for (const d of official.ALL_OFFICIAL_DISTRICTS_FLAT) {
      CANONICAL_I18N_LOWER.set(d.enLow, { en: d.en, hi: d.hi, or: d.or });
      if (!REVERSE_INDIC_MAP.has(d.hiLow)) REVERSE_INDIC_MAP.set(d.hiLow, d.enLow);
      if (!REVERSE_INDIC_MAP.has(d.orLow)) REVERSE_INDIC_MAP.set(d.orLow, d.enLow);
    }

    // Populate 36 States -> Official Districts from verified LGD dataset (zero duplicates, zero garbled names)
    const stateDistricts = new Map<string, IndiaDistrictCentroid[]>();
    for (const [stateEn, distList] of Object.entries(official.OFFICIAL_INDIA_DISTRICTS_BY_STATE)) {
      stateDistricts.set(
        stateEn,
        distList.map((d) => ({
          en: d.en,
          hi: d.hi,
          or: d.or,
          stateEn,
          lat: d.lat,
          lon: d.lon,
        }))
      );
    }

    repairPinCoordinates(pins, cities, districts, states, official.resolveCanonicalDistrictAndState, official.ALL_OFFICIAL_DISTRICTS_FLAT);
    // India Post's own office points (data.gov.in) replace GeoNames' PIN points, many of which are
    // shared placeholders 20–85 km from the real place (Cuttack 753001, all of Paradip …).
    try {
      const centres = await getAllPinCentres();
      applyPostOfficePinCentres(pins, pinMap, districts, states, centres, official.resolveCanonicalDistrictAndState);
      districtsLow.length = 0;
      districts.forEach((d) => districtsLow.push(d.toLowerCase()));
    } catch {
      /* the post-office chunk could not load: keep the GeoNames points */
    }

    return {
      meta: {
        ...mod.GEO_CATALOG_META,
        totalStates: official.OFFICIAL_TOTAL_STATES,
        totalDistricts: official.OFFICIAL_TOTAL_DISTRICTS,
      },
      states,
      statesLow,
      districts,
      districtsLow,
      pins,
      pinMap,
      cities,
      worlds,
      stateDistricts,
      officialDistricts: official.ALL_OFFICIAL_DISTRICTS_FLAT,
      resolveDistrict: official.resolveCanonicalDistrictAndState,
    };
  })();

  return cachedIndexPromise;
}

/**
 * A few GeoNames postal rows carry a wrong position (Panvel at 74.7°E instead of
 * 73.1°E, Repalle in another district, every Ladakh PIN on one point). A wrong
 * position moves sunrise and the Lagna, so on load each row is checked against
 * its own official district: a row much farther away than the district's other
 * rows takes the position of the town of the same name in the same state (and
 * that town's district), else the district centre. Returns how many rows moved.
 */
export interface PinRepairRow {
  main: string;
  distIdx: number;
  stateIdx: number;
  lat: number;
  lon: number;
}

/**
 * Moves every PIN to India Post's centre of that PIN (its head / sub office, or the middle of
 * its branch offices) and to the district India Post files it under; adds PINs GeoNames lacks.
 * A PIN whose offices have no point of their own keeps the GeoNames point when that is inside
 * the right district. Returns how many PINs moved.
 */
export function applyPostOfficePinCentres(
  pins: PinRecord[],
  pinMap: Map<string, PinRecord>,
  districts: string[],
  states: readonly string[],
  centres: ReadonlyMap<string, PinCentre>,
  resolve: (rawDistEn: string, rawStateEn: string) => { stateEn: string; district?: OfficialDistrictEntry }
): number {
  const distIdxOf = new Map<string, number>();
  districts.forEach((d, i) => {
    for (const st of states) {
      const r = resolve(d, st);
      if (r.district && !distIdxOf.has(`${r.stateEn}|${r.district.en}`)) distIdxOf.set(`${r.stateEn}|${r.district.en}`, i);
    }
  });
  const stateIdxOf = new Map<string, number>();
  states.forEach((s, i) => stateIdxOf.set(s.toLowerCase(), i));
  const districtIndex = (stateEn: string, districtEn: string): number => {
    const key = `${stateEn}|${districtEn}`;
    let i = distIdxOf.get(key);
    if (i == null) {
      i = districts.length;
      districts.push(districtEn);
      distIdxOf.set(key, i);
    }
    return i;
  };
  let moved = 0;
  for (const c of centres.values()) {
    const stateIdx = stateIdxOf.get(c.stateEn.toLowerCase());
    if (stateIdx == null || !c.districtEn) continue;
    let rec = pinMap.get(c.pin);
    if (!rec) {
      rec = {
        pin: c.pin,
        main: c.mainOffice,
        mainLow: c.mainOffice.toLowerCase(),
        distIdx: districtIndex(c.stateEn, c.districtEn),
        stateIdx,
        lat: c.lat,
        lon: c.lon,
        aliasesRaw: '',
        aliasesLow: '',
      };
      pins.push(rec);
      pinMap.set(c.pin, rec);
      moved++;
      continue;
    }
    rec.distIdx = districtIndex(c.stateEn, c.districtEn);
    rec.stateIdx = stateIdx;
    if (c.districtOnly) continue;
    if (rec.lat !== c.lat || rec.lon !== c.lon) {
      rec.lat = c.lat;
      rec.lon = c.lon;
      moved++;
    }
  }
  return moved;
}

export function repairPinCoordinates(
  pins: PinRepairRow[],
  cities: readonly { nameLow: string; stateIdx: number; lat: number; lon: number }[],
  districts: readonly string[],
  states: readonly string[],
  resolve: (rawDistEn: string, rawStateEn: string) => { stateEn: string; district?: OfficialDistrictEntry },
  officialFlat: readonly FlatOfficialDistrictRecord[]
): number {
  const km = (a: number, b: number, c: number, d: number) => {
    const r = Math.PI / 180;
    const x = Math.sin(((c - a) * r) / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(((d - b) * r) / 2) ** 2;
    return 12742 * Math.asin(Math.sqrt(x));
  };
  // Measured from the middle of the district: its headquarters can stand at one edge of it.
  const mid = (d: OfficialDistrictEntry) => [d.midLat ?? d.lat, d.midLon ?? d.lon] as const;
  const resolved = pins.map((p) => resolve(p.distIdx >= 0 ? districts[p.distIdx] || '' : '', states[p.stateIdx] || ''));
  const spread = new Map<string, number[]>();
  pins.forEach((p, i) => {
    const d = resolved[i].district;
    if (!d) return;
    const key = `${resolved[i].stateEn}|${d.en}`;
    const list = spread.get(key) || [];
    list.push(km(p.lat, p.lon, ...mid(d)));
    spread.set(key, list);
  });
  const limit = new Map<string, number>();
  for (const [key, list] of spread) {
    const sorted = [...list].sort((a, b) => a - b);
    limit.set(key, Math.max(90, 3 * sorted[sorted.length >> 1]));
  }
  // A point shared by rows of two or more districts is a placeholder, not a real place.
  const pointDistricts = new Map<string, Set<string>>();
  pins.forEach((p, i) => {
    const d = resolved[i].district;
    if (!d) return;
    const key = `${p.lat},${p.lon}`;
    const set = pointDistricts.get(key) || new Set<string>();
    set.add(d.en);
    pointDistricts.set(key, set);
  });
  const districtIdxByLow = new Map<string, number>();
  districts.forEach((d, i) => districtIdxByLow.set(d.toLowerCase(), i));
  const townsByState = new Map<number, Map<string, { lat: number; lon: number }>>();
  for (const c of cities) {
    let m = townsByState.get(c.stateIdx);
    if (!m) townsByState.set(c.stateIdx, (m = new Map()));
    if (!m.has(c.nameLow)) m.set(c.nameLow, c);
  }
  let moved = 0;
  pins.forEach((p, i) => {
    const d = resolved[i].district;
    if (!d) return;
    const stateEn = resolved[i].stateEn;
    const far = km(p.lat, p.lon, ...mid(d));
    const placeholder = (pointDistricts.get(`${p.lat},${p.lon}`)?.size || 0) > 1;
    if (far <= (placeholder ? 80 : limit.get(`${stateEn}|${d.en}`) || 90)) return;
    const base = p.main.replace(/\s*\(.*$/, '').trim().toLowerCase();
    const town = townsByState.get(p.stateIdx)?.get(base);
    if (town) {
      p.lat = town.lat;
      p.lon = town.lon;
      let best: FlatOfficialDistrictRecord | null = null;
      let bestKm = Infinity;
      for (const od of officialFlat) {
        if (od.stateEn !== stateEn) continue;
        const k = Math.min(km(town.lat, town.lon, od.lat, od.lon), km(town.lat, town.lon, ...mid(od)));
        if (k < bestKm) { bestKm = k; best = od; }
      }
      const idxOfBest = best ? districtIdxByLow.get(best.en.toLowerCase()) : undefined;
      if (best && best.en !== d.en && idxOfBest !== undefined) p.distIdx = idxOfBest;
    } else {
      p.lat = d.lat;
      p.lon = d.lon;
    }
    moved++;
  });
  return moved;
}

const POSTAL_STATE_TAG_RE =
  /\s*\((BH|CGH|HP|MH|UP|MP|RJ|GJ|WB|BR|JH|KA|TN|AP|TS|KL|PB|HR|UK|AS|OR|OD|CG|UKD|J&K|JK|GA|TR|MN|ML|MZ|NL|AR|SK|DL|CH|PY)\)\s*$/i;

function cleanPinLocalityName(
  rawName: string,
  rawDistEn: string,
  resolvedDist?: OfficialDistrictEntry
): string {
  let clean = (rawName || '').trim().replace(POSTAL_STATE_TAG_RE, '').trim();
  const parenMatch = clean.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
  if (parenMatch) {
    const base = parenMatch[1].trim();
    const qualLow = parenMatch[2].trim().toLowerCase();
    const distMatches = new Set<string>();
    if (rawDistEn) distMatches.add(rawDistEn.trim().toLowerCase());
    if (resolvedDist) {
      distMatches.add(resolvedDist.en.toLowerCase());
      if (resolvedDist.aliases) {
        for (const a of resolvedDist.aliases) distMatches.add(a.toLowerCase());
      }
    }
    if (distMatches.has(qualLow)) {
      clean = base;
    }
  }
  return clean;
}

function pinRecordToPlace(
  rec: PinRecord,
  idx: IndiaOfflineIndex,
  displayNameOverride?: string,
  idSuffix?: string
): PlaceLocation {
  const rawDistEn = rec.distIdx >= 0 ? idx.districts[rec.distIdx] || '' : '';
  const rawStateEn = idx.states[rec.stateIdx] || 'India';
  const resolved = idx.resolveDistrict(rawDistEn, rawStateEn);
  const stateEn = resolved.stateEn || rawStateEn;
  const distLabel: GeoTrilingualLabel | undefined = resolved.district
    ? { en: resolved.district.en, hi: resolved.district.hi, or: resolved.district.or }
    : rawDistEn
    ? localizeGeoText(rawDistEn)
    : undefined;

  const displayEn = cleanPinLocalityName(
    displayNameOverride || rec.main,
    rawDistEn,
    resolved.district
  );
  const dispLow = displayEn.toLowerCase();
  const nameLabel =
    resolved.district &&
    (dispLow === rawDistEn.trim().toLowerCase() || dispLow === resolved.district.en.toLowerCase())
      ? { en: resolved.district.en, hi: resolved.district.hi, or: resolved.district.or }
      : localizeGeoText(displayEn);

  return {
    id: idSuffix ? `inpin_${rec.pin}_${idSuffix}` : `inpin_${rec.pin}`,
    name: nameLabel,
    district: distLabel,
    state: getStateTrilingualLabelSync(stateEn),
    latitude: rec.lat,
    longitude: rec.lon,
    timezone: 5.5,
    pincode: rec.pin,
  };
}

function cityRecordToPlace(rec: CityRecord, idx: IndiaOfflineIndex, idIdx: number): PlaceLocation {
  const stateEn = rec.dist?.stateEn || idx.states[rec.stateIdx] || 'India';
  const d = rec.dist?.district;
  const district = d ? { en: d.en, hi: d.hi, or: d.or } : undefined;
  return {
    id: `incity_${rec.nameLow.replace(/[^a-z0-9]/g, '_')}_${rec.stateIdx}_${idIdx}`,
    name: district && d!.en.toLowerCase() === rec.nameLow ? { ...district } : localizeGeoText(rec.name),
    ...(district ? { district } : {}),
    state: getStateTrilingualLabelSync(stateEn),
    latitude: rec.lat,
    longitude: rec.lon,
    timezone: 5.5,
  };
}

function worldRecordToPlace(rec: WorldRecord, idIdx: number): PlaceLocation {
  const tzName = zoneOfWorldCity(rec.country, rec.lat, rec.lon, Number.isFinite(rec.tz) ? rec.tz : undefined);
  return {
    id: `world_${rec.nameLow.replace(/[^a-z0-9]/g, '_')}_${idIdx}`,
    name: localizeGeoText(rec.name),
    state: localizeGeoText(rec.country),
    latitude: rec.lat,
    longitude: rec.lon,
    timezone: Number.isFinite(rec.tz) ? rec.tz : estimateTimezoneOffset(rec.lon),
    // Its own zone, so that a summer birth is read with that country's summer time.
    ...(tzName ? { tzName } : {}),
  };
}

function findMatchingAliasToken(rec: PinRecord, qTokens: string[]): { alias: string; quality: number } | null {
  if (!rec.aliasesRaw) return null;
  const parts = rec.aliasesRaw.split(',');
  for (const part of parts) {
    const low = part.toLowerCase();
    for (const qt of qTokens) {
      if (low === qt) return { alias: part, quality: 2 };
      if (low.startsWith(qt)) return { alias: part, quality: 1 };
      if (low.includes(qt)) return { alias: part, quality: 0 };
    }
  }
  return null;
}

/**
 * Fast relevance-ranked Pan-India + Global offline search across ~19,238 India PINs (155,570 post offices),
 * ~6,476 Indian cities/towns, 658 districts across all 36 States & UTs, and 500 major World cities.
 */
export async function searchPanIndiaOfflineAsync(
  query: string,
  limit = 25
): Promise<PlaceLocation[]> {
  const idx = await loadIndiaOfflineIndex();
  const qNorm = normalizeGeoDigits(query || '').trim();
  if (!qNorm) return [];

  // 1. Exact 6-digit PIN Lookup — O(1)
  if (/^\d{6}$/.test(qNorm)) {
    const rec = idx.pinMap.get(qNorm);
    if (!rec) return [];
    const rawDistEn = rec.distIdx >= 0 ? idx.districts[rec.distIdx] || '' : '';
    const rawStateEn = idx.states[rec.stateIdx] || 'India';
    const resolved = idx.resolveDistrict(rawDistEn, rawStateEn);

    const rawCandidates = [
      { raw: rec.main, suffix: undefined as string | undefined },
      ...(rec.aliasesRaw
        ? rec.aliasesRaw
            .split(',')
            .filter(Boolean)
            .slice(0, 11)
            .map((a, i) => ({ raw: a, suffix: `a${i}` as string | undefined }))
        : []),
    ];

    const seenNames = new Set<string>();
    const deduped: Array<{ place: PlaceLocation; isCanonical: boolean }> = [];
    for (const c of rawCandidates) {
      const cleaned = cleanPinLocalityName(c.raw, rawDistEn, resolved.district);
      const low = cleaned.toLowerCase();
      if (!low || seenNames.has(low)) continue;
      seenNames.add(low);
      const isCanonical = CANONICAL_I18N_LOWER.has(low);
      deduped.push({
        place: pinRecordToPlace(rec, idx, cleaned, c.suffix),
        isCanonical,
      });
    }

    // Prioritize verified canonical towns (e.g., Raghunathpur on 754132, Jaipur on 302001) at top
    deduped.sort((a, b) => Number(b.isCanonical) - Number(a.isCanonical));
    return deduped.slice(0, limit).map(x => x.place);
  }

  // 2. Numeric 2–5 digit PIN prefix lookup
  if (/^\d{2,5}$/.test(qNorm)) {
    const out: PlaceLocation[] = [];
    for (let i = 0; i < idx.pins.length; i++) {
      const rec = idx.pins[i];
      if (rec.pin.startsWith(qNorm)) {
        out.push(pinRecordToPlace(rec, idx));
        if (out.length >= limit) break;
      }
    }
    return out;
  }

  const qTokens = indicToLatinTokens(qNorm);
  if (qTokens.length === 0) return [];

  interface ScoredCandidate {
    score: number;
    keyName: string;
    lat: number;
    lon: number;
    materialize: () => PlaceLocation;
  }

  const scored: ScoredCandidate[] = [];

  // 2b. Score all Official LGD Districts (supports EN, Hindi, Odia & legacy aliases)
  for (let i = 0; i < idx.officialDistricts.length; i++) {
    const d = idx.officialDistricts[i];
    const stLow = d.stateEn.toLowerCase();
    let best = 0;
    for (const qt of qTokens) {
      if (qt.length < 2) continue;
      if (d.enLow === qt || d.hiLow === qt || d.orLow === qt || d.aliasesLow.includes(qt)) {
        best = Math.max(best, 940);
      } else if (
        d.enLow.startsWith(qt) ||
        d.hiLow.startsWith(qt) ||
        d.orLow.startsWith(qt) ||
        d.aliasesLow.some(a => a.startsWith(qt))
      ) {
        best = Math.max(best, 760);
      } else if (
        d.enLow.includes(qt) ||
        d.hiLow.includes(qt) ||
        d.orLow.includes(qt) ||
        d.aliasesLow.some(a => a.includes(qt))
      ) {
        best = Math.max(best, 480);
      } else if (stLow === qt) {
        best = Math.max(best, 220);
      }
    }
    if (best > 0) {
      scored.push({
        score: best,
        keyName: d.enLow,
        lat: d.lat,
        lon: d.lon,
        materialize: () => ({
          id: `dist_${stLow.replace(/[^a-z0-9]+/g, '_')}_${d.enLow.replace(/[^a-z0-9]+/g, '_')}`,
          name: { en: d.en, hi: d.hi, or: d.or },
          district: { en: d.en, hi: d.hi, or: d.or },
          state: getStateTrilingualLabelSync(d.stateEn),
          latitude: d.lat,
          longitude: d.lon,
          timezone: 5.5,
        }),
      });
    }
  }

  // 3. Score India Cities (~6,476 towns/cities)
  for (let i = 0; i < idx.cities.length; i++) {
    const c = idx.cities[i];
    const stLow = idx.statesLow[c.stateIdx] || '';
    const popBonus = Math.min(80, Math.log10(Math.max(10, c.pop)) * 10);
    let best = 0;
    for (const qt of qTokens) {
      if (qt.length < 2) continue;
      if (c.nameLow === qt) best = Math.max(best, 900 + popBonus);
      else if (c.nameLow.startsWith(qt)) best = Math.max(best, 700 + popBonus);
      else if (c.nameLow.includes(qt)) best = Math.max(best, 450 + popBonus);
      else if (stLow.startsWith(qt) || stLow === qt) best = Math.max(best, 250 + popBonus);
    }
    if (best > 0) {
      scored.push({
        score: best,
        keyName: c.nameLow,
        lat: c.lat,
        lon: c.lon,
        materialize: () => cityRecordToPlace(c, idx, i),
      });
    }
  }

  // 4. Score World Cities (~500 global diaspora hubs)
  for (let i = 0; i < idx.worlds.length; i++) {
    const w = idx.worlds[i];
    let best = 0;
    for (const qt of qTokens) {
      if (qt.length < 2) continue;
      if (w.nameLow === qt) best = Math.max(best, 850);
      else if (w.nameLow.startsWith(qt)) best = Math.max(best, 650);
      else if (w.nameLow.includes(qt) || w.countryLow === qt || w.countryLow.startsWith(qt)) {
        best = Math.max(best, 400);
      }
    }
    if (best > 0) {
      scored.push({
        score: best,
        keyName: w.nameLow,
        lat: w.lat,
        lon: w.lon,
        materialize: () => worldRecordToPlace(w, i),
      });
    }
  }

  // 5. Score India PIN codes & 155,570 Post-Office / Village localities
  for (let i = 0; i < idx.pins.length; i++) {
    const p = idx.pins[i];
    const distLow = p.distIdx >= 0 ? idx.districtsLow[p.distIdx] || '' : '';
    const stateLow = idx.statesLow[p.stateIdx] || '';

    let best = 0;
    let aliasOverride: string | undefined;

    for (const qt of qTokens) {
      if (qt.length < 2) continue;
      if (p.mainLow === qt) {
        best = Math.max(best, 800);
      } else if (p.mainLow.startsWith(qt)) {
        best = Math.max(best, 620);
      } else if (p.aliasesLow && p.aliasesLow.includes(qt)) {
        const hit = findMatchingAliasToken(p, qTokens);
        if (hit) {
          const s = hit.quality === 2 ? 780 : hit.quality === 1 ? 580 : 320;
          if (s > best) {
            best = s;
            aliasOverride = hit.alias;
          }
        }
      } else if (p.mainLow.includes(qt)) {
        best = Math.max(best, 300);
      } else if (distLow && (distLow === qt || distLow.startsWith(qt))) {
        best = Math.max(best, 360);
      } else if (stateLow && stateLow === qt && best === 0) {
        best = 180;
      }
    }

    if (best > 0) {
      scored.push({
        score: best,
        keyName: (aliasOverride || p.main).toLowerCase(),
        lat: p.lat,
        lon: p.lon,
        materialize: () => pinRecordToPlace(p, idx, aliasOverride, aliasOverride ? 'v' : undefined),
      });
    }
  }

  scored.sort((a, b) => b.score - a.score);

  const out: PlaceLocation[] = [];
  const seenKeys: { name: string; lat: number; lon: number; pin?: string }[] = [];

  for (let i = 0; i < scored.length; i++) {
    const item = scored[i];
    const dup = seenKeys.some(
      s =>
        s.name === item.keyName &&
        Math.abs(s.lat - item.lat) < 0.05 &&
        Math.abs(s.lon - item.lon) < 0.05
    );
    if (dup) continue;

    const place = item.materialize();
    seenKeys.push({ name: item.keyName, lat: item.lat, lon: item.lon, pin: place.pincode });
    out.push(place);
    if (out.length >= limit) break;
  }

  return out;
}

function haversineKmFast(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const toRad = Math.PI / 180;
  const dLat = (lat2 - lat1) * toRad;
  const dLon = (lon2 - lon1) * toRad;
  const a =
    Math.sin(dLat * 0.5) ** 2 +
    Math.cos(lat1 * toRad) * Math.cos(lat2 * toRad) * Math.sin(dLon * 0.5) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Ultra-fast bounding-box + Haversine reverse geocoder across all 19,238 India PINs, 6,476 India cities, and 500 World cities.
 */
/** A post office as a place, with its district in all three languages. */
export function postOfficeToPlace(o: PostOffice): PlaceLocation {
  const official = (OFFICIAL_INDIA_DISTRICTS_BY_STATE[o.stateEn] || []).find((d) => d.en === o.districtEn);
  const district = official
    ? { en: official.en, hi: official.hi, or: official.or }
    : o.districtEn
    ? localizeGeoText(o.districtEn)
    : undefined;
  const dLow = (official?.en || o.districtEn || '').toLowerCase();
  const name = dLow && o.name.toLowerCase() === dLow && district ? { ...district } : localizeGeoText(o.name);
  return {
    id: `inpo_${o.pin}_${o.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
    name,
    district,
    state: getStateTrilingualLabelSync(o.stateEn),
    latitude: o.lat,
    longitude: o.lon,
    timezone: 5.5,
    pincode: o.pin,
  };
}

/** Where a GPS point is, in words: nearest post office / village, its town, and the next ones. */
export interface NearestPlaceResult {
  place: PlaceLocation;
  distanceKm: number;
  /** Big town or city the point is inside, when the nearest office is a part of it. */
  town?: GeoTrilingualLabel;
  /** Other villages / offices close by (nearest first), to correct the name with one tap. */
  nearby?: { place: PlaceLocation; distanceKm: number }[];
  /** True when the point is outside India (Panchang clock is still IST). */
  outsideIndia?: boolean;
}

/** Radius (km) of a town of this population, to say "you are in <town>". */
export function townRadiusKm(pop: number): number {
  return pop >= 10000 ? Math.min(25, 4 * Math.sqrt(pop / 100000)) : 0;
}

export async function findNearestPanIndiaLocationAsync(lat: number, lon: number): Promise<NearestPlaceResult> {
  const base = await findNearestCatalogPlaceAsync(lat, lon);
  if (base.outsideIndia) return base;
  let near: NearOffice[] = [];
  try {
    near = await nearestPostOffices(lat, lon, 16, 25);
  } catch {
    near = [];
  }
  if (!near.length) return base;
  const idx = await loadIndiaOfflineIndex();
  // The place is named after a village or a town, never after "Collectorate" or a sorting office.
  const plain = near.filter((n) => !isServiceOffice(n.office.name));
  const named = plain.length ? plain : near;
  const around = voteDistrict(near);
  let town: CityRecord | null = null;
  let townKm = Infinity;
  // A small town inside a very big city (Hashtsal in Delhi) is one of its localities: it names the
  // place only when one really stands there.
  const inBigCity = idx.cities.some(
    (c) => c.pop >= 3000000 && haversineKmFast(lat, lon, c.lat, c.lon) <= townRadiusKm(c.pop) && (!c.dist || !around || c.dist.stateEn === around.stateEn)
  );
  for (const c of idx.cities) {
    const locality = inBigCity && c.pop < (around?.stateEn === 'Delhi' ? 3000000 : 300000);
    const r = locality ? Math.min(2, townRadiusKm(c.pop)) : townRadiusKm(c.pop);
    if (!r || Math.abs(c.lat - lat) > 0.6 || Math.abs(c.lon - lon) > 0.6) continue;
    const d = haversineKmFast(lat, lon, c.lat, c.lon);
    if (d > r || d >= townKm) continue;
    // Across a state border one is no longer in the town (Noida is not Delhi).
    if (d > 5 && c.dist && around && c.dist.stateEn !== around.stateEn) continue;
    // A small town counts only when a post office of its name stands there too.
    if (c.pop < 100000) {
      const key = placeKey(c.name);
      if (!near.some((n) => placeKey(n.office.name.replace(/\s*\(.*$/, '')) === key)) continue;
    }
    townKm = d;
    town = c;
  }
  const offices = named.map((n) => ({ place: postOfficeToPlace(n.office), distanceKm: n.distanceKm }));
  if (town) {
    // Inside a town: the town is the name people know ("Patna", "Bhubaneswar"); the localities
    // (Postal Park, KIIT …) are offered below it to pick instead. The district is the town's own,
    // but a very big city lies in several: there the offices around the point decide.
    const wide = (town.pop >= 1000000 && townKm > 3) || townKm > 8;
    const own = town.dist;
    const pick = wide && around && (!own || around.stateEn === own.stateEn) ? around : own ? { stateEn: own.stateEn, districtEn: own.district.en } : around;
    const first =
      named.find((n) => pick && n.office.stateEn === pick.stateEn && n.office.districtEn === pick.districtEn) ||
      named.find((n) => pick && n.office.stateEn === pick.stateEn) ||
      named[0];
    const base = postOfficeToPlace(first.office);
    const official = pick && (OFFICIAL_INDIA_DISTRICTS_BY_STATE[pick.stateEn] || []).find((d) => d.en === pick.districtEn);
    const district = official ? { en: official.en, hi: official.hi, or: official.or } : base.district;
    // The headquarters town is written like its district ("Jagatsinghapur" in the catalog).
    const name = district && placeKey(district.en) === placeKey(town.name) ? { ...district } : localizeGeoText(town.name);
    const place: PlaceLocation = {
      ...base,
      id: `${base.id}_town`,
      name,
      district,
      state: pick ? getStateTrilingualLabelSync(pick.stateEn) : base.state,
    };
    // The point is inside the town: no "x km from <town>".
    return { place, distanceKm: 0, nearby: offices.filter((o) => o.place.name.en.toLowerCase() !== name.en.toLowerCase()).slice(0, 6) };
  }
  // A head / sub office carries the name people know: it goes first when it is hardly farther.
  // Of two such offices the block town on our own list goes first (Raghunathpur before Tarpur).
  const heads = named.map((n, i) => ({ n, i })).filter(({ n }) => n.office.type !== 'b' && n.distanceKm <= named[0].distanceKm + 1);
  const listed = heads.find(({ n }) => ODISHA_COMPREHENSIVE_LOCATIONS.some((p) => p.pincode === n.office.pin && placeKey(p.name.en) === placeKey(n.office.name)));
  const at = (listed || heads[0])?.i ?? 0;
  return { place: offices[at].place, distanceKm: named[at].distanceKm, nearby: offices.filter((_, i) => i !== at).slice(0, 6) };
}

/** Nearest town / PIN / world city from the GeoNames catalog (fallback, and outside India). */
async function findNearestCatalogPlaceAsync(lat: number, lon: number): Promise<NearestPlaceResult> {
  const idx = await loadIndiaOfflineIndex();

  const searchWindow = (degBox: number) => {
    let bestCity: { rec: CityRecord; idx: number; dist: number } | null = null;
    let bestPin: { rec: PinRecord; dist: number } | null = null;
    let bestWorld: { rec: WorldRecord; idx: number; dist: number } | null = null;

    for (let i = 0; i < idx.cities.length; i++) {
      const c = idx.cities[i];
      if (degBox < 180 && (Math.abs(c.lat - lat) > degBox || Math.abs(c.lon - lon) > degBox)) continue;
      const d = haversineKmFast(lat, lon, c.lat, c.lon);
      if (!bestCity || d < bestCity.dist) bestCity = { rec: c, idx: i, dist: d };
    }

    for (let i = 0; i < idx.pins.length; i++) {
      const p = idx.pins[i];
      if (degBox < 180 && (Math.abs(p.lat - lat) > degBox || Math.abs(p.lon - lon) > degBox)) continue;
      const d = haversineKmFast(lat, lon, p.lat, p.lon);
      if (!bestPin || d < bestPin.dist) bestPin = { rec: p, dist: d };
    }

    for (let i = 0; i < idx.worlds.length; i++) {
      const w = idx.worlds[i];
      if (degBox < 180 && (Math.abs(w.lat - lat) > degBox || Math.abs(w.lon - lon) > degBox)) continue;
      const d = haversineKmFast(lat, lon, w.lat, w.lon);
      if (!bestWorld || d < bestWorld.dist) bestWorld = { rec: w, idx: i, dist: d };
    }

    return { bestCity, bestPin, bestWorld };
  };

  let hit = searchWindow(0.5);
  if (!hit.bestCity && !hit.bestPin && !hit.bestWorld) {
    hit = searchWindow(2.5);
  }
  if (!hit.bestCity && !hit.bestPin && !hit.bestWorld) {
    hit = searchWindow(180);
  }

  const cityDist = hit.bestCity ? hit.bestCity.dist : Infinity;
  const pinDist = hit.bestPin ? hit.bestPin.dist : Infinity;
  const worldDist = hit.bestWorld ? hit.bestWorld.dist : Infinity;

  // Outside India (world hub closer than any India point)
  if (worldDist < cityDist && worldDist < pinDist && hit.bestWorld) {
    return {
      place: worldRecordToPlace(hit.bestWorld.rec, hit.bestWorld.idx),
      distanceKm: hit.bestWorld.dist,
      outsideIndia: true,
    };
  }

  // Prefer canonical India city if within 3 km of the closest PIN centroid
  if (hit.bestCity && hit.bestCity.dist <= pinDist + 3) {
    return {
      place: cityRecordToPlace(hit.bestCity.rec, idx, hit.bestCity.idx),
      distanceKm: hit.bestCity.dist,
    };
  }

  if (hit.bestPin) {
    return {
      place: pinRecordToPlace(hit.bestPin.rec, idx),
      distanceKm: hit.bestPin.dist,
    };
  }

  // Fallback
  return {
    place: cityRecordToPlace(idx.cities[0], idx, 0),
    distanceKm: 0,
  };
}

const INDIA_36_STATES_SYNC: GeoTrilingualLabel[] = Object.keys(OFFICIAL_INDIA_DISTRICTS_BY_STATE).map(
  (st) => getStateTrilingualLabelSync(st)
);

export const OFFICIAL_TOTAL_DISTRICTS_COUNT = OFFICIAL_TOTAL_DISTRICTS;
export const OFFICIAL_TOTAL_STATES_COUNT = OFFICIAL_TOTAL_STATES;

/**
 * 0ms synchronous access to all 36 official Indian States & Union Territories (never touches heavy PIN catalog).
 */
export function getAllIndiaStatesSync(): GeoTrilingualLabel[] {
  return INDIA_36_STATES_SYNC;
}

/**
 * 0ms synchronous access to all official LGD districts for a given Indian State/UT.
 */
export function getDistrictsForStateSync(stateEn: string): IndiaDistrictCentroid[] {
  const clean = (stateEn || '').trim();
  if (!clean) return [];
  let key = clean;
  if (!OFFICIAL_INDIA_DISTRICTS_BY_STATE[key]) {
    const low = clean.toLowerCase();
    const matched = Object.keys(OFFICIAL_INDIA_DISTRICTS_BY_STATE).find((k) => k.toLowerCase() === low);
    if (!matched) return [];
    key = matched;
  }
  return OFFICIAL_INDIA_DISTRICTS_BY_STATE[key].map((d) => ({
    en: d.en,
    hi: d.hi,
    or: d.or,
    stateEn: key,
    lat: d.lat,
    lon: d.lon,
  }));
}

export async function getAllIndiaStatesAsync(): Promise<GeoTrilingualLabel[]> {
  return INDIA_36_STATES_SYNC;
}

export async function getDistrictsForStateAsync(stateEn: string): Promise<IndiaDistrictCentroid[]> {
  return getDistrictsForStateSync(stateEn);
}

export async function getIndiaCatalogMetaAsync(): Promise<GeoCatalogMeta> {
  return {
    totalPins: 19578,
    totalPostOffices: 165507,
    totalIndiaCities: 6476,
    totalDistricts: OFFICIAL_TOTAL_DISTRICTS,
    totalStates: OFFICIAL_TOTAL_STATES,
    totalWorldCities: 500,
    source: 'India Post (GODL-India), GeoNames (CC BY 4.0)',
  };
}

/** One PIN area (or town) inside a district, for the picker's district screen. */
export interface DistrictPlaceEntry {
  /** Ready to save: own coordinates of this PIN area / town. */
  place: PlaceLocation;
  /** Post offices / villages served by this PIN (India Post spelling). */
  villages: string[];
  /** India Post's own point of a village / office of this PIN, when it has one. */
  villagePoints?: Record<string, { lat: number; lon: number }>;
}

const districtPlacesCache = new Map<string, DistrictPlaceEntry[]>();

/**
 * Every PIN area and town of one official district, with its own coordinates, for users who
 * keep GPS off. A PIN belongs to the district India Post files it under. India Post does not know
 * the newest districts yet (Beawar, Balotra, Maihar …): those list the PIN areas nearest to them,
 * and the user, who knows the district, picks. Sorted by name. Offline.
 */
export async function getPlacesInDistrictAsync(stateEn: string, districtEn: string): Promise<DistrictPlaceEntry[]> {
  const key = `${stateEn}|${districtEn}`;
  const hit = districtPlacesCache.get(key);
  if (hit) return hit;
  const idx = await loadIndiaOfflineIndex();
  const official = getDistrictsForStateSync(stateEn);
  const target = official.find((d) => d.en === districtEn);
  if (!target) return [];
  const entriesOfState = OFFICIAL_INDIA_DISTRICTS_BY_STATE[target.stateEn];
  const nearestOfficial = (lat: number, lon: number): string => {
    let best = '';
    let bestD = Infinity;
    for (const d of entriesOfState) {
      const far = districtNearness(d, lat, lon);
      if (far < bestD) {
        bestD = far;
        best = d.en;
      }
    }
    return best;
  };
  const districtOf = (rec: PinRecord) => idx.resolveDistrict(rec.distIdx >= 0 ? idx.districts[rec.distIdx] || '' : '', idx.states[rec.stateIdx] || '');
  const filed = idx.pins.some((rec) => {
    const r = districtOf(rec);
    return r.stateEn === target.stateEn && r.district?.en === target.en;
  });
  const listed = (lat: number, lon: number) =>
    haversineKmFast(lat, lon, target.lat, target.lon) <= 20 || nearestOfficial(lat, lon) === target.en;
  const stateLow = target.stateEn.toLowerCase();
  const out: DistrictPlaceEntry[] = [];
  const seen = new Set<string>();
  for (const rec of idx.pins) {
    const resolved = districtOf(rec);
    if ((resolved.stateEn || '').toLowerCase() !== stateLow) continue;
    const byName = resolved.district?.en === target.en;
    // The nearest district centre decides only when the PIN's own district is unknown: a PIN
    // near a border (Astarang, Puri) is closer to the next district's centre.
    if (!byName && (filed ? resolved.district || nearestOfficial(rec.lat, rec.lon) !== target.en : !listed(rec.lat, rec.lon))) continue;
    const place = pinRecordToPlace(rec, idx);
    // Show the district this list belongs to, even when GeoNames used an older one.
    place.district = { en: target.en, hi: target.hi, or: target.or };
    let villages = rec.aliasesRaw
      ? Array.from(new Set(rec.aliasesRaw.split(',').map((v) => v.trim()).filter((v) => v && v.toLowerCase() !== rec.mainLow)))
      : [];
    let villagePoints: Record<string, { lat: number; lon: number }> | undefined;
    const offices = await getPinOffices(rec.pin).catch(() => [] as PostOffice[]);
    if (offices.length) {
      villagePoints = {};
      for (const o of offices) if (o.precision === 'exact') villagePoints[o.name] = { lat: o.lat, lon: o.lon };
      villages = Array.from(new Set(offices.map((o) => o.name).filter((v) => v.toLowerCase() !== rec.mainLow)));
    }
    seen.add(place.name.en.toLowerCase());
    out.push({ place, villages, villagePoints });
  }
  idx.cities.forEach((c, i) => {
    if ((idx.states[c.stateIdx] || '').toLowerCase() !== stateLow) return;
    if (seen.has(c.nameLow)) return;
    const own = c.dist?.district.en;
    if (own !== target.en && (own && filed ? true : !listed(c.lat, c.lon))) return;
    const place = cityRecordToPlace(c, idx, i);
    place.district = { en: target.en, hi: target.hi, or: target.or };
    seen.add(c.nameLow);
    out.push({ place, villages: [] });
  });
  out.sort((a, b) => a.place.name.en.localeCompare(b.place.name.en, 'en'));
  districtPlacesCache.set(key, out);
  return out;
}

/**
 * Filters a district's list by what the user typed (English, Hindi or Odia letters, or a PIN).
 * A village name hit is returned as its own row, named after the village, with the PIN area's
 * coordinates (that is the most exact point the free data has for it).
 */
export function filterDistrictPlaces(entries: DistrictPlaceEntry[], query: string, limit = 60): DistrictPlaceEntry[] {
  const q = normalizeGeoDigits((query || '').trim());
  if (!q) return entries;
  const tokens = /^[0-9]+$/.test(q) ? [q] : indicToLatinTokens(q).map((t) => t.toLowerCase()).filter(Boolean);
  if (!tokens.length) return [];
  // Odia / Hindi letters turned into Latin rarely match the English spelling letter for letter
  // (ଖଲିକୋଟ → "khalikota", data "Khallikote"), so also compare consonant outlines.
  const skeletons = tokens.map(placeSkeleton).filter((k) => k.length >= 3);
  // 0 = name starts with what was typed, 1 = a word of it does, 2 = typed text inside,
  // 3 = same consonant outline, -1 = no match. Best matches come first.
  const rank = (s: string): number => {
    const low = s.toLowerCase();
    if (tokens.some((t) => low.startsWith(t))) return 0;
    if (tokens.some((t) => low.split(/[^a-z0-9]+/).some((w) => w.startsWith(t)))) return 1;
    if (tokens.some((t) => low.includes(t))) return 2;
    if (!skeletons.length) return -1;
    const sk = placeSkeleton(low);
    if (skeletons.some((k) => sk.startsWith(k))) return 1;
    return skeletons.some((k) => sk.includes(k)) ? 3 : -1;
  };
  const hits: { e: DistrictPlaceEntry; score: number }[] = [];
  for (const e of entries) {
    const own = e.place.pincode && e.place.pincode.startsWith(q) ? 0 : rank(e.place.name.en);
    if (own >= 0) {
      hits.push({ e, score: own });
      continue;
    }
    let best = -1;
    let village = '';
    for (const v of e.villages) {
      const r = rank(v);
      if (r >= 0 && (best < 0 || r < best)) { best = r; village = v; }
    }
    if (best >= 0) {
      const label = localizeGeoText(village);
      hits.push({
        e: {
          place: {
            ...e.place,
            id: `${e.place.id}_${village.toLowerCase().replace(/[^a-z0-9]/g, '_')}`,
            name: label,
            // The village's own India Post point when it has one, else its PIN area's centre.
            latitude: e.villagePoints?.[village]?.lat ?? e.place.latitude,
            longitude: e.villagePoints?.[village]?.lon ?? e.place.longitude,
          },
          villages: [e.place.name.en],
        },
        score: best + 0.5,
      });
    }
  }
  const out = hits
    .map((h, i) => ({ ...h, i }))
    .sort((a, b) => a.score - b.score || a.i - b.i)
    .slice(0, limit)
    .map((h) => h.e);
  return out;
}

/** Consonant outline of a Latin place name: no vowels, no doubled letters ("Khallikote" → "khlkt"). */
export function placeSkeleton(text: string): string {
  return (text || '')
    .toLowerCase()
    .replace(/[^a-z]/g, '')
    .replace(/[aeiouy]/g, '')
    .replace(/(.)\1+/g, '$1');
}
