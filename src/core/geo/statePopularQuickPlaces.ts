import type { PlaceLocation } from '../jataka/odisha_geography_db';
import { getDistrictsForStateSync } from './indiaOfflineSearch';
import { getStateTrilingualName, stripStateSuffix } from '../panjika/odia_calendar_engine';

export interface QuickHubSeed {
  slug: string;
  en: string;
  hi: string;
  or: string;
  /** Exact official parent district name in English (from getDistrictsForStateSync) */
  districtEn?: string;
  lat: number;
  lon: number;
  pincode?: string;
}

/**
 * Curated popular cities, district headquarters, and sacred Panchang hubs
 * strictly scoped to each of India's 36 official States & Union Territories.
 */
const STATE_POPULAR_QUICK_SEEDS: Record<string, readonly QuickHubSeed[]> = {
  'Andaman and Nicobar Islands': [
    { slug: 'port_blair', en: 'Sri Vijaya Puram (Port Blair)', hi: 'श्री विजयपुरम (पोर्ट ब्लेयर)', or: 'ଶ୍ରୀ ବିଜୟପୁରମ (ପୋର୍ଟ ବ୍ଲେୟାର)', districtEn: 'South Andaman', lat: 11.6234, lon: 92.7265, pincode: '744101' },
    { slug: 'swaraj_dweep', en: 'Swaraj Dweep (Havelock)', hi: 'स्वराज द्वीप (हैवलॉक)', or: 'ସ୍ୱରାଜ ଦ୍ୱୀପ (ହାଭଲକ୍)', districtEn: 'South Andaman', lat: 11.9761, lon: 92.9876, pincode: '744211' },
    { slug: 'diglipur', en: 'Diglipur', hi: 'दिगलीपुर', or: 'ଦିଗଲିପୁର', districtEn: 'North and Middle Andaman', lat: 13.2667, lon: 92.9764, pincode: '744202' },
    { slug: 'mayabunder', en: 'Mayabunder', hi: 'मायाबंदर', or: 'ମାୟାବନ୍ଦର', districtEn: 'North and Middle Andaman', lat: 12.9229, lon: 92.8992, pincode: '744204' },
    { slug: 'car_nicobar', en: 'Car Nicobar', hi: 'कार निकोबार', or: 'କାର ନିକୋବର', districtEn: 'Nicobar', lat: 9.1530, lon: 92.8190, pincode: '744301' },
    { slug: 'campbell_bay', en: 'Campbell Bay', hi: 'कैंपबेल बे', or: 'କ୍ୟାମ୍ପବେଲ ବେ', districtEn: 'Nicobar', lat: 7.0145, lon: 93.9277, pincode: '744302' },
  ],
  'Andhra Pradesh': [
    { slug: 'tirupati', en: 'Tirupati (Tirumala)', hi: 'तिरुपति (तिरुमला)', or: 'ତିରୁପତି (ତିରୁମାଳା)', districtEn: 'Tirupati', lat: 13.6288, lon: 79.4192, pincode: '517501' },
    { slug: 'visakhapatnam', en: 'Visakhapatnam', hi: 'विशाखापत्तनम', or: 'ବିଶାଖାପାଟଣା', districtEn: 'Visakhapatnam', lat: 17.6868, lon: 83.2185, pincode: '530001' },
    { slug: 'vijayawada', en: 'Vijayawada', hi: 'विजयवाड़ा', or: 'ବିଜୟୱାଡ଼ା', districtEn: 'NTR', lat: 16.5062, lon: 80.6480, pincode: '520001' },
    { slug: 'amaravati', en: 'Amaravati', hi: 'अमरावती', or: 'ଅମରାବତୀ', districtEn: 'Palnadu', lat: 16.5131, lon: 80.5165, pincode: '522020' },
    { slug: 'srisailam', en: 'Srisailam', hi: 'श्रीशैलम', or: 'ଶ୍ରୀଶୈଳମ', districtEn: 'Nandyal', lat: 16.0733, lon: 78.8687, pincode: '518101' },
    { slug: 'simhachalam', en: 'Simhachalam', hi: 'सिंहाचलम', or: 'ସିଂହାଚଳମ', districtEn: 'Visakhapatnam', lat: 17.7663, lon: 83.2505, pincode: '530028' },
    { slug: 'guntur', en: 'Guntur', hi: 'गुंटूर', or: 'ଗୁଣ୍ଟୁର', districtEn: 'Guntur', lat: 16.3067, lon: 80.4365, pincode: '522001' },
    { slug: 'rajahmundry', en: 'Rajahmundry', hi: 'राजमुंदरी', or: 'ରାଜମହେନ୍ଦ୍ରବରମ', districtEn: 'East Godavari', lat: 17.0005, lon: 81.8040, pincode: '533101' },
  ],
  'Arunachal Pradesh': [
    { slug: 'itanagar', en: 'Itanagar', hi: 'ईटानगर', or: 'ଇଟାନଗର', districtEn: 'Papum Pare', lat: 27.0844, lon: 93.6053, pincode: '791111' },
    { slug: 'tawang', en: 'Tawang', hi: 'तवांग', or: 'ତୱାଙ୍ଗ', districtEn: 'Tawang', lat: 27.5861, lon: 91.8594, pincode: '790104' },
    { slug: 'parashuram_kund', en: 'Parashuram Kund', hi: 'परशुराम कुंड', or: 'ପର୍ଶୁରାମ କୁଣ୍ଡ', districtEn: 'Lohit', lat: 27.8780, lon: 96.3642, pincode: '792102' },
    { slug: 'ziro', en: 'Ziro', hi: 'जीरो', or: 'ଜିରୋ', districtEn: 'Lower Subansiri', lat: 27.5950, lon: 93.8385, pincode: '791120' },
    { slug: 'pasighat', en: 'Pasighat', hi: 'पासीघाट', or: 'ପାସୀଘାଟ', districtEn: 'East Siang', lat: 28.0619, lon: 95.3260, pincode: '791102' },
    { slug: 'bomdila', en: 'Bomdila', hi: 'बोमडिला', or: 'ବୋମଡ଼ିଲା', districtEn: 'West Kameng', lat: 27.2646, lon: 92.4159, pincode: '790001' },
  ],
  'Assam': [
    { slug: 'guwahati', en: 'Guwahati (Kamakhya)', hi: 'गुवाहाटी (कामाख्या)', or: 'ଗୁଆହାଟୀ (କାମାକ୍ଷା)', districtEn: 'Kamrup Metropolitan', lat: 26.1445, lon: 91.7362, pincode: '781001' },
    { slug: 'dispur', en: 'Dispur', hi: 'दिसपुर', or: 'ଦିସପୁର', districtEn: 'Kamrup Metropolitan', lat: 26.1433, lon: 91.7898, pincode: '781006' },
    { slug: 'dibrugarh', en: 'Dibrugarh', hi: 'डिब्रूगढ़', or: 'ଡିବ୍ରୁଗଡ଼', districtEn: 'Dibrugarh', lat: 27.4728, lon: 94.9120, pincode: '786001' },
    { slug: 'silchar', en: 'Silchar', hi: 'सिलचर', or: 'ସିଲଚର', districtEn: 'Cachar', lat: 24.8333, lon: 92.7789, pincode: '788001' },
    { slug: 'jorhat', en: 'Jorhat', hi: 'जोरहाट', or: 'ଜୋରହାଟ', districtEn: 'Jorhat', lat: 26.7509, lon: 94.2037, pincode: '785001' },
    { slug: 'majuli', en: 'Majuli', hi: 'माजुली', or: 'ମାଜୁଲୀ', districtEn: 'Majuli', lat: 26.9547, lon: 94.1656, pincode: '785106' },
    { slug: 'tezpur', en: 'Tezpur', hi: 'तेजपुर', or: 'ତେଜପୁର', districtEn: 'Sonitpur', lat: 26.6528, lon: 92.7926, pincode: '784001' },
  ],
  'Bihar': [
    { slug: 'patna', en: 'Patna', hi: 'पटना', or: 'ପାଟନା', districtEn: 'Patna', lat: 25.5941, lon: 85.1376, pincode: '800001' },
    { slug: 'gaya', en: 'Gaya (Bodh Gaya)', hi: 'गया (बोधगया)', or: 'ଗୟା (ବୋଧଗୟା)', districtEn: 'Gaya', lat: 24.7914, lon: 85.0002, pincode: '823001' },
    { slug: 'darbhanga', en: 'Darbhanga', hi: 'दरभंगा', or: 'ଦରଭଙ୍ଗା', districtEn: 'Darbhanga', lat: 26.1542, lon: 85.8918, pincode: '846004' },
    { slug: 'muzaffarpur', en: 'Muzaffarpur', hi: 'मुजफ्फरपुर', or: 'ମୁଜାଫରପୁର', districtEn: 'Muzaffarpur', lat: 26.1197, lon: 85.3910, pincode: '842001' },
    { slug: 'bhagalpur', en: 'Bhagalpur', hi: 'भागलपुर', or: 'ଭାଗଲପୁର', districtEn: 'Bhagalpur', lat: 25.2425, lon: 86.9842, pincode: '812001' },
    { slug: 'rajgir', en: 'Rajgir (Nalanda)', hi: 'राजगीर (नालंदा)', or: 'ରାଜଗୀର (ନାଳନ୍ଦା)', districtEn: 'Nalanda', lat: 25.0258, lon: 85.4193, pincode: '803116' },
    { slug: 'sitamarhi', en: 'Sitamarhi', hi: 'सीतामढ़ी', or: 'ସୀତାମଢ଼ୀ', districtEn: 'Sitamarhi', lat: 26.5887, lon: 85.5013, pincode: '843302' },
    { slug: 'buxar', en: 'Buxar', hi: 'बक्सर', or: 'ବକ୍ସର', districtEn: 'Buxar', lat: 25.5647, lon: 83.9777, pincode: '802101' },
  ],
  'Chandigarh': [
    { slug: 'chandigarh', en: 'Chandigarh', hi: 'चंडीगढ़', or: 'ଚଣ୍ଡିଗଡ଼', districtEn: 'Chandigarh', lat: 30.7333, lon: 76.7794, pincode: '160017' },
    { slug: 'sector_17', en: 'Sector 17 (Chandigarh)', hi: 'सेक्टर 17 (चंडीगढ़)', or: 'ସେକ୍ଟର ୧୭ (ଚଣ୍ଡିଗଡ଼)', districtEn: 'Chandigarh', lat: 30.7405, lon: 76.7824, pincode: '160017' },
    { slug: 'sukhna_lake', en: 'Sukhna Lake', hi: 'सुखना झील', or: 'ସୁଖନା ହ୍ରଦ', districtEn: 'Chandigarh', lat: 30.7421, lon: 76.8188, pincode: '160001' },
    { slug: 'manimajra', en: 'Manimajra', hi: 'मनीमाजरा', or: 'ମଣିମାଜରା', districtEn: 'Chandigarh', lat: 30.7135, lon: 76.8359, pincode: '160101' },
    { slug: 'dhanas', en: 'Dhanas', hi: 'धनास', or: 'ଧନାସ', districtEn: 'Chandigarh', lat: 30.7586, lon: 76.7434, pincode: '160014' },
  ],
  'Chhattisgarh': [
    { slug: 'raipur', en: 'Raipur', hi: 'रायपुर', or: 'ରାୟପୁର', districtEn: 'Raipur', lat: 21.2514, lon: 81.6296, pincode: '492001' },
    { slug: 'bilaspur', en: 'Bilaspur', hi: 'बिलासपुर', or: 'ବିଳାସପୁର', districtEn: 'Bilaspur', lat: 22.0797, lon: 82.1409, pincode: '495001' },
    { slug: 'jagdalpur', en: 'Jagdalpur (Danteshwari)', hi: 'जगदलपुर (दंतेश्वरी)', or: 'ଜଗଦଲପୁର (ଦନ୍ତେଶ୍ୱରୀ)', districtEn: 'Bastar', lat: 19.0748, lon: 82.0080, pincode: '494001' },
    { slug: 'rajim', en: 'Rajim', hi: 'राजिम', or: 'ରାଜିମ', districtEn: 'Gariaband', lat: 20.9675, lon: 81.8825, pincode: '493885' },
    { slug: 'dongargarh', en: 'Dongargarh', hi: 'डोंगरगढ़', or: 'ଡୋଙ୍ଗରଗଡ଼', districtEn: 'Rajnandgaon', lat: 21.1869, lon: 80.7544, pincode: '491445' },
    { slug: 'durg_bhilai', en: 'Durg (Bhilai)', hi: 'दुर्ग (भिलाई)', or: 'ଦୁର୍ଗ (ଭିଲାଇ)', districtEn: 'Durg', lat: 21.1904, lon: 81.2849, pincode: '491001' },
    { slug: 'korba', en: 'Korba', hi: 'कोरबा', or: 'କୋରବା', districtEn: 'Korba', lat: 22.3595, lon: 82.7501, pincode: '495677' },
  ],
  'Dadra and Nagar Haveli and Daman and Diu': [
    { slug: 'daman', en: 'Daman', hi: 'दमन', or: 'ଦମନ', districtEn: 'Daman', lat: 20.3974, lon: 72.8328, pincode: '396210' },
    { slug: 'diu', en: 'Diu', hi: 'दीव', or: 'ଦିଉ', districtEn: 'Diu', lat: 20.7144, lon: 70.9874, pincode: '362520' },
    { slug: 'silvassa', en: 'Silvassa', hi: 'सिलवासा', or: 'ସିଲଭାସା', districtEn: 'Dadra and Nagar Haveli', lat: 20.2766, lon: 73.0169, pincode: '396230' },
    { slug: 'nani_daman', en: 'Nani Daman', hi: 'नानी दमन', or: 'ନାନୀ ଦମନ', districtEn: 'Daman', lat: 20.4170, lon: 72.8390, pincode: '396210' },
    { slug: 'dadra', en: 'Dadra', hi: 'दादरा', or: 'ଦାଦ୍ରା', districtEn: 'Dadra and Nagar Haveli', lat: 20.3208, lon: 72.9718, pincode: '396193' },
  ],
  'Delhi': [
    { slug: 'new_delhi', en: 'New Delhi', hi: 'नई दिल्ली', or: 'ନୂଆଦିଲ୍ଲୀ', districtEn: 'New Delhi', lat: 28.6139, lon: 77.2090, pincode: '110001' },
    { slug: 'old_delhi', en: 'Central Delhi (Chandni Chowk)', hi: 'मध्य दिल्ली (चांदनी चौक)', or: 'ମଧ୍ୟ ଦିଲ୍ଲୀ (ଚାନ୍ଦନୀ ଚୌକ)', districtEn: 'Central Delhi', lat: 28.6506, lon: 77.2303, pincode: '110006' },
    { slug: 'akshardham', en: 'Akshardham (East Delhi)', hi: 'अक्षरधाम (पूर्वी दिल्ली)', or: 'ଅକ୍ଷରଧାମ (ପୂର୍ବ ଦିଲ୍ଲୀ)', districtEn: 'East Delhi', lat: 28.6127, lon: 77.2773, pincode: '110092' },
    { slug: 'chhatarpur', en: 'Chhatarpur (South Delhi)', hi: 'छतरपुर (दक्षिणी दिल्ली)', or: 'ଛତରପୁର (ଦକ୍ଷିଣ ଦିଲ୍ଲୀ)', districtEn: 'South Delhi', lat: 28.5067, lon: 77.1749, pincode: '110074' },
    { slug: 'kalkaji', en: 'Kalkaji', hi: 'कालकाजी', or: 'କାଳକାଜୀ', districtEn: 'South East Delhi', lat: 28.5498, lon: 77.2588, pincode: '110019' },
    { slug: 'dwarka_delhi', en: 'Dwarka (South West Delhi)', hi: 'द्वारका (दक्षिण पश्चिम दिल्ली)', or: 'ଦ୍ୱାରକା (ଦକ୍ଷିଣ-ପଶ୍ଚିମ ଦିଲ୍ଲୀ)', districtEn: 'South West Delhi', lat: 28.5921, lon: 77.0460, pincode: '110075' },
  ],
  'Goa': [
    { slug: 'panaji', en: 'Panaji', hi: 'पणजी', or: 'ପାଣାଜୀ', districtEn: 'North Goa', lat: 15.4909, lon: 73.8278, pincode: '403001' },
    { slug: 'margao', en: 'Margao', hi: 'मडगांव', or: 'ମଡଗାଓଁ', districtEn: 'South Goa', lat: 15.2832, lon: 73.9862, pincode: '403601' },
    { slug: 'ponda', en: 'Ponda (Mangeshi)', hi: 'पोंडा (मंगेशी)', or: 'ପୋଣ୍ଡା (ମଙ୍ଗେଶୀ)', districtEn: 'South Goa', lat: 15.4027, lon: 74.0079, pincode: '403401' },
    { slug: 'mapusa', en: 'Mapusa', hi: 'मापुसा', or: 'ମାପୁସା', districtEn: 'North Goa', lat: 15.5937, lon: 73.8142, pincode: '403507' },
    { slug: 'vasco', en: 'Vasco da Gama', hi: 'वास्को डी गामा', or: 'ଭାସ୍କୋ ଦା ଗାମା', districtEn: 'South Goa', lat: 15.3982, lon: 73.8113, pincode: '403802' },
    { slug: 'old_goa', en: 'Old Goa', hi: 'ओल्ड गोवा', or: 'ଓଲ୍ଡ ଗୋଆ', districtEn: 'North Goa', lat: 15.5009, lon: 73.9116, pincode: '403402' },
  ],
  'Gujarat': [
    { slug: 'ahmedabad', en: 'Ahmedabad', hi: 'अहमदाबाद', or: 'ଅହମ୍ମଦାବାଦ', districtEn: 'Ahmedabad', lat: 23.0225, lon: 72.5714, pincode: '380001' },
    { slug: 'gandhinagar', en: 'Gandhinagar', hi: 'गांधीनगर', or: 'ଗାନ୍ଧୀନଗର', districtEn: 'Gandhinagar', lat: 23.2156, lon: 72.6369, pincode: '382010' },
    { slug: 'surat', en: 'Surat', hi: 'सूरत', or: 'ସୁରଟ', districtEn: 'Surat', lat: 21.1702, lon: 72.8311, pincode: '395003' },
    { slug: 'dwarka', en: 'Dwarka', hi: 'द्वारका', or: 'ଦ୍ୱାରକା', districtEn: 'Devbhoomi Dwarka', lat: 22.2442, lon: 68.9685, pincode: '361335' },
    { slug: 'somnath', en: 'Somnath (Veraval)', hi: 'सोमनाथ (वेरावल)', or: 'ସୋମନାଥ (ଭେରାୱଲ)', districtEn: 'Gir Somnath', lat: 20.8880, lon: 70.4012, pincode: '362268' },
    { slug: 'vadodara', en: 'Vadodara', hi: 'वडोदरा', or: 'ବଡ଼ୋଦରା', districtEn: 'Vadodara', lat: 22.3072, lon: 73.1812, pincode: '390001' },
    { slug: 'rajkot', en: 'Rajkot', hi: 'राजकोट', or: 'ରାଜକୋଟ', districtEn: 'Rajkot', lat: 22.3039, lon: 70.8022, pincode: '360001' },
    { slug: 'ambaji', en: 'Ambaji', hi: 'अंबाजी', or: 'ଅମ୍ବାଜୀ', districtEn: 'Banaskantha', lat: 24.3310, lon: 72.8517, pincode: '385110' },
  ],
  'Haryana': [
    { slug: 'kurukshetra', en: 'Kurukshetra', hi: 'कुरुक्षेत्र', or: 'କୁରୁକ୍ଷେତ୍ର', districtEn: 'Kurukshetra', lat: 29.9695, lon: 76.8783, pincode: '136118' },
    { slug: 'gurugram', en: 'Gurugram', hi: 'गुरुग्राम', or: 'ଗୁରୁଗ୍ରାମ', districtEn: 'Gurugram', lat: 28.4595, lon: 77.0266, pincode: '122001' },
    { slug: 'faridabad', en: 'Faridabad', hi: 'फरीदाबाद', or: 'ଫରିଦାବାଦ', districtEn: 'Faridabad', lat: 28.4089, lon: 77.3178, pincode: '121001' },
    { slug: 'panipat', en: 'Panipat', hi: 'पानीपत', or: 'ପାନିପତ', districtEn: 'Panipat', lat: 29.3909, lon: 76.9635, pincode: '132103' },
    { slug: 'panchkula', en: 'Panchkula', hi: 'पंचकूला', or: 'ପଞ୍ଚକୁଲା', districtEn: 'Panchkula', lat: 30.6942, lon: 76.8606, pincode: '134109' },
    { slug: 'ambala', en: 'Ambala', hi: 'अंबाला', or: 'ଅମ୍ବାଲା', districtEn: 'Ambala', lat: 30.3782, lon: 76.7767, pincode: '134003' },
    { slug: 'hisar', en: 'Hisar', hi: 'हिसार', or: 'ହିସାର', districtEn: 'Hisar', lat: 29.1492, lon: 75.7217, pincode: '125001' },
  ],
  'Himachal Pradesh': [
    { slug: 'shimla', en: 'Shimla', hi: 'शिमला', or: 'ଶିମଳା', districtEn: 'Shimla', lat: 31.1048, lon: 77.1734, pincode: '171001' },
    { slug: 'kangra', en: 'Kangra (Jwalamukhi)', hi: 'कांगड़ा (ज्वालामुखी)', or: 'କାଙ୍ଗଡ଼ା (ଜ୍ୱାଳାମୁଖୀ)', districtEn: 'Kangra', lat: 32.0998, lon: 76.2691, pincode: '176001' },
    { slug: 'dharamshala', en: 'Dharamshala', hi: 'धर्मशाला', or: 'ଧର୍ମଶାଳା', districtEn: 'Kangra', lat: 32.2190, lon: 76.3234, pincode: '176215' },
    { slug: 'manali', en: 'Manali (Kullu)', hi: 'मनाली (कुल्लू)', or: 'ମନାଲୀ (କୁଲ୍ଲୁ)', districtEn: 'Kullu', lat: 32.2432, lon: 77.1892, pincode: '175131' },
    { slug: 'mandi', en: 'Mandi', hi: 'मंडी', or: 'ମଣ୍ଡି', districtEn: 'Mandi', lat: 31.7087, lon: 76.9320, pincode: '175001' },
    { slug: 'chamba', en: 'Chamba', hi: 'चम्बा', or: 'ଚମ୍ବା', districtEn: 'Chamba', lat: 32.5534, lon: 76.1258, pincode: '176310' },
    { slug: 'solan', en: 'Solan', hi: 'सोलन', or: 'ସୋଲାନ', districtEn: 'Solan', lat: 30.9084, lon: 77.0999, pincode: '173212' },
  ],
  'Jammu and Kashmir': [
    { slug: 'jammu', en: 'Jammu', hi: 'जम्मू', or: 'ଜାମ୍ମୁ', districtEn: 'Jammu', lat: 32.7266, lon: 74.8570, pincode: '180001' },
    { slug: 'katra', en: 'Katra (Vaishno Devi)', hi: 'कटरा (वैष्णो देवी)', or: 'କଟରା (ବୈଷ୍ଣୋ ଦେବୀ)', districtEn: 'Reasi', lat: 32.9916, lon: 74.9318, pincode: '182301' },
    { slug: 'srinagar', en: 'Srinagar', hi: 'श्रीनगर', or: 'ଶ୍ରୀନଗର', districtEn: 'Srinagar', lat: 34.0837, lon: 74.7973, pincode: '190001' },
    { slug: 'anantnag', en: 'Anantnag', hi: 'अनंतनाग', or: 'ଅନନ୍ତନାଗ', districtEn: 'Anantnag', lat: 33.7311, lon: 75.1487, pincode: '192101' },
    { slug: 'udhampur', en: 'Udhampur', hi: 'उधमपुर', or: 'ଉଧମପୁର', districtEn: 'Udhampur', lat: 32.9160, lon: 75.1416, pincode: '182101' },
    { slug: 'baramulla', en: 'Baramulla', hi: 'बारामूला', or: 'ବାରାମୂଳା', districtEn: 'Baramulla', lat: 34.1980, lon: 74.3636, pincode: '193101' },
    { slug: 'kathua', en: 'Kathua', hi: 'कठुआ', or: 'କଠୁଆ', districtEn: 'Kathua', lat: 32.3865, lon: 75.5173, pincode: '184101' },
  ],
  'Jharkhand': [
    { slug: 'ranchi', en: 'Ranchi', hi: 'रांची', or: 'ରାଞ୍ଚି', districtEn: 'Ranchi', lat: 23.3441, lon: 85.3096, pincode: '834001' },
    { slug: 'deoghar', en: 'Deoghar (Baidyanath)', hi: 'देवघर (बैद्यनाथ)', or: 'ଦେଓଘର (ବୈଦ୍ୟନାଥ)', districtEn: 'Deoghar', lat: 24.4852, lon: 86.6948, pincode: '814112' },
    { slug: 'jamshedpur', en: 'Jamshedpur', hi: 'जमशेदपुर', or: 'ଜାମସେଦପୁର', districtEn: 'East Singhbhum', lat: 22.8046, lon: 86.2029, pincode: '831001' },
    { slug: 'dhanbad', en: 'Dhanbad', hi: 'धनबाद', or: 'ଧନବାଦ', districtEn: 'Dhanbad', lat: 23.7957, lon: 86.4304, pincode: '826001' },
    { slug: 'hazaribagh', en: 'Hazaribagh', hi: 'हज़ारीबाग', or: 'ହଜାରିବାଗ', districtEn: 'Hazaribagh', lat: 23.9925, lon: 85.3637, pincode: '825301' },
    { slug: 'bokaro', en: 'Bokaro', hi: 'बोकारो', or: 'ବୋକାରୋ', districtEn: 'Bokaro', lat: 23.6693, lon: 86.1511, pincode: '827001' },
    { slug: 'dumka', en: 'Dumka (Basukinath)', hi: 'दुमका (बासुकीनाथ)', or: 'ଦୁମକା (ବାସୁକୀନାଥ)', districtEn: 'Dumka', lat: 24.2685, lon: 87.2485, pincode: '814101' },
  ],
  'Karnataka': [
    { slug: 'bengaluru', en: 'Bengaluru', hi: 'बेंगलुरु', or: 'ବେଙ୍ଗାଲୁରୁ', districtEn: 'Bengaluru Urban', lat: 12.9716, lon: 77.5946, pincode: '560001' },
    { slug: 'mysuru', en: 'Mysuru', hi: 'मैसूरु', or: 'ମହୀଶୂର', districtEn: 'Mysuru', lat: 12.2958, lon: 76.6394, pincode: '570001' },
    { slug: 'udupi', en: 'Udupi', hi: 'उडुपी', or: 'ଉଡୁପୀ', districtEn: 'Udupi', lat: 13.3409, lon: 74.7421, pincode: '576101' },
    { slug: 'mangaluru', en: 'Mangaluru', hi: 'मंगलुरु', or: 'ମାଙ୍ଗାଲୁରୁ', districtEn: 'Dakshina Kannada', lat: 12.9141, lon: 74.8560, pincode: '575001' },
    { slug: 'hubballi', en: 'Hubballi (Dharwad)', hi: 'हुब्बल्ली (धारवाड़)', or: 'ହୁବଳୀ (ଧାରୱାଡ଼)', districtEn: 'Dharwad', lat: 15.3647, lon: 75.1240, pincode: '580020' },
    { slug: 'gokarna', en: 'Gokarna', hi: 'गोकर्ण', or: 'ଗୋକର୍ଣ୍ଣ', districtEn: 'Uttara Kannada', lat: 14.5479, lon: 74.3188, pincode: '581326' },
    { slug: 'hampi', en: 'Hampi', hi: 'हम्पी', or: 'ହାମ୍ପି', districtEn: 'Vijayanagara', lat: 15.3350, lon: 76.4600, pincode: '583239' },
    { slug: 'belagavi', en: 'Belagavi', hi: 'बेलगावी', or: 'ବେଲଗାଭୀ', districtEn: 'Belagavi', lat: 15.8497, lon: 74.4977, pincode: '590001' },
  ],
  'Kerala': [
    { slug: 'thiruvananthapuram', en: 'Thiruvananthapuram', hi: 'तिरुवनंतपुरम', or: 'ତିରୁଅନନ୍ତପୁରମ', districtEn: 'Thiruvananthapuram', lat: 8.5241, lon: 76.9366, pincode: '695001' },
    { slug: 'kochi', en: 'Kochi (Ernakulam)', hi: 'कोच्चि (एर्नाकुलम)', or: 'କୋଚି (ଏର୍ଣ୍ଣାକୁଲମ)', districtEn: 'Ernakulam', lat: 9.9312, lon: 76.2673, pincode: '682001' },
    { slug: 'guruvayur', en: 'Guruvayur', hi: 'गुरुवायुर', or: 'ଗୁରୁବାୟୁର', districtEn: 'Thrissur', lat: 10.5949, lon: 76.0369, pincode: '680101' },
    { slug: 'thrissur', en: 'Thrissur', hi: 'त्रिशूर', or: 'ତ୍ରିଶୂର', districtEn: 'Thrissur', lat: 10.5276, lon: 76.2144, pincode: '680001' },
    { slug: 'kozhikode', en: 'Kozhikode', hi: 'कोझिकोड', or: 'କୋଝିକୋଡ଼', districtEn: 'Kozhikode', lat: 11.2588, lon: 75.7804, pincode: '673001' },
    { slug: 'sabarimala', en: 'Sabarimala', hi: 'सबरीमाला', or: 'ଶବରୀମାଳା', districtEn: 'Pathanamthitta', lat: 9.4366, lon: 77.0810, pincode: '689713' },
    { slug: 'palakkad', en: 'Palakkad', hi: 'पलक्कड़', or: 'ପଲକ୍କଡ଼', districtEn: 'Palakkad', lat: 10.7867, lon: 76.6548, pincode: '678001' },
  ],
  'Ladakh': [
    { slug: 'leh', en: 'Leh', hi: 'लेह', or: 'ଲେହ', districtEn: 'Leh', lat: 34.1526, lon: 77.5771, pincode: '194101' },
    { slug: 'kargil', en: 'Kargil', hi: 'कारगिल', or: 'କାରଗିଲ', districtEn: 'Kargil', lat: 34.5539, lon: 76.1349, pincode: '194103' },
    { slug: 'nubra', en: 'Nubra (Diskit)', hi: 'नुब्रा (डिस्किट)', or: 'ନୁବ୍ରା (ଡିସ୍କିଟ)', districtEn: 'Leh', lat: 34.5453, lon: 77.5562, pincode: '194401' },
    { slug: 'alchi', en: 'Alchi', hi: 'अलची', or: 'ଆଲଚୀ', districtEn: 'Leh', lat: 34.2241, lon: 77.1753, pincode: '194106' },
    { slug: 'drass', en: 'Drass', hi: 'द्रास', or: 'ଦ୍ରାସ', districtEn: 'Kargil', lat: 34.4267, lon: 75.7521, pincode: '194102' },
  ],
  'Lakshadweep': [
    { slug: 'kavaratti', en: 'Kavaratti', hi: 'कवरत्ती', or: 'କବରତ୍ତୀ', districtEn: 'Lakshadweep', lat: 10.5667, lon: 72.6417, pincode: '682555' },
    { slug: 'agatti', en: 'Agatti', hi: 'अगाती', or: 'ଅଗତ୍ତି', districtEn: 'Lakshadweep', lat: 10.8532, lon: 72.1943, pincode: '682553' },
    { slug: 'minicoy', en: 'Minicoy', hi: 'मिनिकॉय', or: 'ମିନିକୟ', districtEn: 'Lakshadweep', lat: 8.2821, lon: 73.0479, pincode: '682559' },
    { slug: 'andrott', en: 'Andrott', hi: 'अंदरोत्त', or: 'ଆନ୍ଦ୍ରୋତ', districtEn: 'Lakshadweep', lat: 10.8190, lon: 73.6797, pincode: '682551' },
    { slug: 'kalpeni', en: 'Kalpeni', hi: 'कल्पेनी', or: 'କଳ୍ପେନୀ', districtEn: 'Lakshadweep', lat: 10.0750, lon: 73.6435, pincode: '682557' },
    { slug: 'bangaram', en: 'Bangaram', hi: 'बंगारम', or: 'ବଙ୍ଗାରମ', districtEn: 'Lakshadweep', lat: 10.9410, lon: 72.2880, pincode: '682553' },
  ],
  'Madhya Pradesh': [
    { slug: 'ujjain', en: 'Ujjain (Mahakal)', hi: 'उज्जैन (महाकाल)', or: 'ଉଜ୍ଜୟିନୀ (ମହାକାଳ)', districtEn: 'Ujjain', lat: 23.1765, lon: 75.7885, pincode: '456001' },
    { slug: 'bhopal', en: 'Bhopal', hi: 'भोपाल', or: 'ଭୋପାଳ', districtEn: 'Bhopal', lat: 23.2599, lon: 77.4126, pincode: '462001' },
    { slug: 'indore', en: 'Indore', hi: 'इंदौर', or: 'ଇନ୍ଦୋର', districtEn: 'Indore', lat: 22.7196, lon: 75.8577, pincode: '452001' },
    { slug: 'jabalpur', en: 'Jabalpur', hi: 'जबलपुर', or: 'ଜବଲପୁର', districtEn: 'Jabalpur', lat: 23.1815, lon: 79.9864, pincode: '482001' },
    { slug: 'gwalior', en: 'Gwalior', hi: 'ग्वालियर', or: 'ଗ୍ୱାଲିୟର', districtEn: 'Gwalior', lat: 26.2183, lon: 78.1828, pincode: '474001' },
    { slug: 'omkareshwar', en: 'Omkareshwar', hi: 'ओंकारेश्वर', or: 'ଓଁକାରେଶ୍ୱର', districtEn: 'Khandwa', lat: 22.2456, lon: 76.1510, pincode: '450554' },
    { slug: 'chitrakoot', en: 'Chitrakoot', hi: 'चित्रकूट', or: 'ଚିତ୍ରକୂଟ', districtEn: 'Satna', lat: 25.1740, lon: 80.8655, pincode: '485334' },
    { slug: 'khajuraho', en: 'Khajuraho', hi: 'खजुराहो', or: 'ଖଜୁରାହୋ', districtEn: 'Chhatarpur', lat: 24.8318, lon: 79.9199, pincode: '471606' },
  ],
  'Maharashtra': [
    { slug: 'mumbai', en: 'Mumbai', hi: 'मुंबई', or: 'ମୁମ୍ବାଇ', districtEn: 'Mumbai City', lat: 19.0760, lon: 72.8777, pincode: '400001' },
    { slug: 'pune', en: 'Pune', hi: 'पुणे', or: 'ପୁଣେ', districtEn: 'Pune', lat: 18.5204, lon: 73.8567, pincode: '411001' },
    { slug: 'nashik', en: 'Nashik (Trimbakeshwar)', hi: 'नासिक (त्र्यंबकेश्वर)', or: 'ନାସିକ (ତ୍ର୍ୟମ୍ବକେଶ୍ୱର)', districtEn: 'Nashik', lat: 19.9975, lon: 73.7898, pincode: '422001' },
    { slug: 'nagpur', en: 'Nagpur', hi: 'नागपुर', or: 'ନାଗପୁର', districtEn: 'Nagpur', lat: 21.1458, lon: 79.0882, pincode: '440001' },
    { slug: 'shirdi', en: 'Shirdi', hi: 'शिरडी', or: 'ଶିରିଡ଼ି', districtEn: 'Ahilyanagar', lat: 19.7645, lon: 74.4762, pincode: '423109' },
    { slug: 'kolhapur', en: 'Kolhapur (Mahalaxmi)', hi: 'कोल्हापुर (महालक्ष्मी)', or: 'କୋଲ୍ହାପୁର (ମହାଲକ୍ଷ୍ମୀ)', districtEn: 'Kolhapur', lat: 16.7050, lon: 74.2433, pincode: '416001' },
    { slug: 'sambhajinagar', en: 'Chhatrapati Sambhajinagar', hi: 'छत्रपति संभाजीनगर', or: 'ଛତ୍ରପତି ସମ୍ଭାଜୀନଗର', districtEn: 'Chhatrapati Sambhajinagar', lat: 19.8762, lon: 75.3433, pincode: '431001' },
    { slug: 'pandharpur', en: 'Pandharpur', hi: 'पंढरपुर', or: 'ପଣ୍ଢରପୁର', districtEn: 'Solapur', lat: 17.6746, lon: 75.3237, pincode: '413304' },
  ],
  'Manipur': [
    { slug: 'imphal', en: 'Imphal', hi: 'इम्फाल', or: 'ଇମ୍ଫାଲ', districtEn: 'Imphal West', lat: 24.8170, lon: 93.9368, pincode: '795001' },
    { slug: 'bishnupur_mn', en: 'Bishnupur (Moirang)', hi: 'बिष्णुपुर (मोइरांग)', or: 'ବିଷ୍ଣୁପୁର (ମୋଇରାଙ୍ଗ)', districtEn: 'Bishnupur', lat: 24.6075, lon: 93.7649, pincode: '795126' },
    { slug: 'thoubal', en: 'Thoubal', hi: 'थौबल', or: 'ଥୌବଲ', districtEn: 'Thoubal', lat: 24.6331, lon: 93.9983, pincode: '795138' },
    { slug: 'ukhrul', en: 'Ukhrul', hi: 'उखरूल', or: 'ଉଖରୁଲ', districtEn: 'Ukhrul', lat: 25.0977, lon: 94.3617, pincode: '795142' },
    { slug: 'churachandpur', en: 'Churachandpur', hi: 'चुराचांदपुर', or: 'ଚୁରାଚାନ୍ଦପୁର', districtEn: 'Churachandpur', lat: 24.3338, lon: 93.6946, pincode: '795128' },
    { slug: 'senapati', en: 'Senapati', hi: 'सेनापति', or: 'ସେନାପତି', districtEn: 'Senapati', lat: 25.2671, lon: 94.0224, pincode: '795106' },
  ],
  'Meghalaya': [
    { slug: 'shillong', en: 'Shillong', hi: 'शिलॉन्ग', or: 'ଶିଲଂ', districtEn: 'East Khasi Hills', lat: 25.5788, lon: 91.8933, pincode: '793001' },
    { slug: 'cherrapunji', en: 'Cherrapunji (Sohra)', hi: 'चेरापूंजी (सोहरा)', or: 'ଚେରାପୁଞ୍ଜି (ସୋହରା)', districtEn: 'East Khasi Hills', lat: 25.2702, lon: 91.7323, pincode: '793108' },
    { slug: 'tura', en: 'Tura', hi: 'तुरा', or: 'ତୁରା', districtEn: 'West Garo Hills', lat: 25.5142, lon: 90.2030, pincode: '794001' },
    { slug: 'jowai', en: 'Jowai (Nartiang)', hi: 'जोवाई (नारतियांग)', or: 'ଜୋୱାଇ (ନାରତିଆଙ୍ଗ)', districtEn: 'West Jaintia Hills', lat: 25.4465, lon: 92.1997, pincode: '793150' },
    { slug: 'nongpoh', en: 'Nongpoh', hi: 'नोंगपोह', or: 'ନୋଙ୍ଗପୋହ', districtEn: 'Ri-Bhoi', lat: 25.9016, lon: 91.8760, pincode: '793102' },
    { slug: 'dawki', en: 'Dawki', hi: 'डॉकी', or: 'ଡୌକୀ', districtEn: 'West Jaintia Hills', lat: 25.1846, lon: 92.0189, pincode: '793109' },
  ],
  'Mizoram': [
    { slug: 'aizawl', en: 'Aizawl', hi: 'आइज़ोल', or: 'ଆଇଜୱଲ', districtEn: 'Aizawl', lat: 23.7271, lon: 92.7176, pincode: '796001' },
    { slug: 'lunglei', en: 'Lunglei', hi: 'लुंगलेई', or: 'ଲୁଙ୍ଗଲେଇ', districtEn: 'Lunglei', lat: 22.8806, lon: 92.7470, pincode: '796701' },
    { slug: 'champhai', en: 'Champhai', hi: 'चम्फाई', or: 'ଚମ୍ଫାଇ', districtEn: 'Champhai', lat: 23.4744, lon: 93.3292, pincode: '796321' },
    { slug: 'kolasib', en: 'Kolasib', hi: 'कोलासिब', or: 'କୋଲାସିବ', districtEn: 'Kolasib', lat: 24.2252, lon: 92.6787, pincode: '796081' },
    { slug: 'serchhip', en: 'Serchhip', hi: 'सेरछिप', or: 'ସେରଛିପ', districtEn: 'Serchhip', lat: 23.3417, lon: 92.8502, pincode: '796181' },
  ],
  'Nagaland': [
    { slug: 'kohima', en: 'Kohima', hi: 'कोहिमा', or: 'କୋହିମା', districtEn: 'Kohima', lat: 25.6751, lon: 94.1086, pincode: '797001' },
    { slug: 'dimapur', en: 'Dimapur', hi: 'दीमापुर', or: 'ଦିମାପୁର', districtEn: 'Dimapur', lat: 25.9091, lon: 93.7266, pincode: '797112' },
    { slug: 'mokokchung', en: 'Mokokchung', hi: 'मोकोकचुंग', or: 'ମୋକୋକଚୁଙ୍ଗ', districtEn: 'Mokokchung', lat: 26.3220, lon: 94.5137, pincode: '798601' },
    { slug: 'mon', en: 'Mon', hi: 'मोन', or: 'ମୋନ', districtEn: 'Mon', lat: 26.7500, lon: 95.1000, pincode: '798621' },
    { slug: 'wokha', en: 'Wokha', hi: 'वोखा', or: 'ୱୋଖା', districtEn: 'Wokha', lat: 26.0933, lon: 94.2623, pincode: '797111' },
  ],
  'Odisha': [
    { slug: 'puri', en: 'Puri (Shri Kshetra)', hi: 'पुरी (श्रीक्षेत्र)', or: 'ପୁରୀ (ଶ୍ରୀକ୍ଷେତ୍ର)', districtEn: 'Puri', lat: 19.8135, lon: 85.8312, pincode: '752001' },
    { slug: 'bhubaneswar', en: 'Bhubaneswar', hi: 'भुवनेश्वर', or: 'ଭୁବନେଶ୍ୱର', districtEn: 'Khordha', lat: 20.2961, lon: 85.8245, pincode: '751001' },
    { slug: 'cuttack', en: 'Cuttack', hi: 'कटक', or: 'କଟକ', districtEn: 'Cuttack', lat: 20.4625, lon: 85.8828, pincode: '753001' },
    { slug: 'sambalpur', en: 'Sambalpur', hi: 'संबलपुर', or: 'ସମ୍ବଲପୁର', districtEn: 'Sambalpur', lat: 21.4669, lon: 83.9812, pincode: '768001' },
    { slug: 'berhampur', en: 'Berhampur (Brahmapur)', hi: 'बरहमपुर', or: 'ବ୍ରହ୍ମପୁର', districtEn: 'Ganjam', lat: 19.3150, lon: 84.7941, pincode: '760001' },
    { slug: 'rourkela', en: 'Rourkela', hi: 'राउरकेला', or: 'ରାଉରକେଲା', districtEn: 'Sundargarh', lat: 22.2604, lon: 84.8536, pincode: '769001' },
    { slug: 'balasore', en: 'Balasore', hi: 'बालेश्वर', or: 'ବାଲେଶ୍ୱର', districtEn: 'Balasore', lat: 21.4934, lon: 86.9135, pincode: '756001' },
    { slug: 'konark', en: 'Konark', hi: 'कोणार्क', or: 'କୋଣାର୍କ', districtEn: 'Puri', lat: 19.8876, lon: 86.0945, pincode: '752111' },
  ],
  'Puducherry': [
    { slug: 'puducherry', en: 'Puducherry', hi: 'पुदुचेरी', or: 'ପୁଦୁଚେରୀ', districtEn: 'Puducherry', lat: 11.9416, lon: 79.8083, pincode: '605001' },
    { slug: 'auroville', en: 'Auroville', hi: 'ऑरोविल', or: 'ଅରୋଭିଲ', districtEn: 'Puducherry', lat: 12.0070, lon: 79.8106, pincode: '605101' },
    { slug: 'karaikal', en: 'Karaikal', hi: 'कराइकल', or: 'କାରାଇକାଲ', districtEn: 'Karaikal', lat: 10.9254, lon: 79.8380, pincode: '609602' },
    { slug: 'yanam', en: 'Yanam', hi: 'यनम', or: 'ୟନମ', districtEn: 'Yanam', lat: 16.7331, lon: 82.2156, pincode: '533464' },
    { slug: 'mahe', en: 'Mahe', hi: 'माहे', or: 'ମାହେ', districtEn: 'Mahe', lat: 11.7017, lon: 75.5347, pincode: '673310' },
  ],
  'Punjab': [
    { slug: 'amritsar', en: 'Amritsar', hi: 'अमृतसर', or: 'ଅମୃତସର', districtEn: 'Amritsar', lat: 31.6340, lon: 74.8723, pincode: '143001' },
    { slug: 'ludhiana', en: 'Ludhiana', hi: 'लुधियाना', or: 'ଲୁଧିଆନା', districtEn: 'Ludhiana', lat: 30.9010, lon: 75.8573, pincode: '141001' },
    { slug: 'jalandhar', en: 'Jalandhar', hi: 'जालंधर', or: 'ଜଳନ୍ଧର', districtEn: 'Jalandhar', lat: 31.3260, lon: 75.5762, pincode: '144001' },
    { slug: 'patiala', en: 'Patiala', hi: 'पटियाला', or: 'ପଟିଆଲା', districtEn: 'Patiala', lat: 30.3398, lon: 76.3869, pincode: '147001' },
    { slug: 'bathinda', en: 'Bathinda', hi: 'बठिंडा', or: 'ବଠିଣ୍ଡା', districtEn: 'Bathinda', lat: 30.2110, lon: 74.9455, pincode: '151001' },
    { slug: 'anandpur_sahib', en: 'Anandpur Sahib', hi: 'आनंदपुर साहिब', or: 'ଆନନ୍ଦପୁର ସାହିବ', districtEn: 'Rupnagar', lat: 31.2369, lon: 76.4987, pincode: '140118' },
    { slug: 'mohali', en: 'Mohali', hi: 'मोहाली', or: 'ମୋହାଲି', districtEn: 'Sahibzada Ajit Singh Nagar', lat: 30.7046, lon: 76.7179, pincode: '160055' },
  ],
  'Rajasthan': [
    { slug: 'jaipur', en: 'Jaipur', hi: 'जयपुर', or: 'ଜୟପୁର (ରାଜସ୍ଥାନ)', districtEn: 'Jaipur', lat: 26.9124, lon: 75.7873, pincode: '302001' },
    { slug: 'udaipur', en: 'Udaipur', hi: 'उदयपुर', or: 'ଉଦୟପୁର', districtEn: 'Udaipur', lat: 24.5854, lon: 73.7125, pincode: '313001' },
    { slug: 'jodhpur', en: 'Jodhpur', hi: 'जोधपुर', or: 'ଯୋଧପୁର', districtEn: 'Jodhpur', lat: 26.2389, lon: 73.0243, pincode: '342001' },
    { slug: 'pushkar', en: 'Pushkar (Ajmer)', hi: 'पुष्कर (अजमेर)', or: 'ପୁଷ୍କର (ଅଜମେର)', districtEn: 'Ajmer', lat: 26.4897, lon: 74.5511, pincode: '305022' },
    { slug: 'bikaner', en: 'Bikaner', hi: 'बीकानेर', or: 'ବିକାନେର', districtEn: 'Bikaner', lat: 28.0229, lon: 73.3119, pincode: '334001' },
    { slug: 'kota', en: 'Kota', hi: 'कोटा', or: 'କୋଟା', districtEn: 'Kota', lat: 25.2138, lon: 75.8648, pincode: '324001' },
    { slug: 'jaisalmer', en: 'Jaisalmer', hi: 'जैसलमेर', or: 'ଜୈସଲମେର', districtEn: 'Jaisalmer', lat: 26.9157, lon: 70.9083, pincode: '345001' },
    { slug: 'nathdwara', en: 'Nathdwara', hi: 'नाथद्वारा', or: 'ନାଥଦ୍ୱାରା', districtEn: 'Rajsamand', lat: 24.9288, lon: 73.8190, pincode: '313301' },
  ],
  'Sikkim': [
    { slug: 'gangtok', en: 'Gangtok', hi: 'गंगटोक', or: 'ଗ୍ୟାଙ୍ଗଟକ୍', districtEn: 'Gangtok', lat: 27.3314, lon: 88.6138, pincode: '737101' },
    { slug: 'namchi', en: 'Namchi', hi: 'नामची', or: 'ନାମଚୀ', districtEn: 'Namchi', lat: 27.1670, lon: 88.3652, pincode: '737126' },
    { slug: 'pelling', en: 'Pelling (Gyalshing)', hi: 'पेलिंग (ग्यालशिंग)', or: 'ପେଲିଂ (ଗ୍ୟାଲଶିଙ୍ଗ)', districtEn: 'Gyalshing', lat: 27.3198, lon: 88.2400, pincode: '737113' },
    { slug: 'mangan', en: 'Mangan', hi: 'मंगन', or: 'ମଙ୍ଗନ', districtEn: 'Mangan', lat: 27.5082, lon: 88.5326, pincode: '737116' },
    { slug: 'ravangla', en: 'Ravangla', hi: 'रावांगला', or: 'ରାୱାଙ୍ଗଲା', districtEn: 'Namchi', lat: 27.3067, lon: 88.3640, pincode: '737139' },
    { slug: 'pakyong', en: 'Pakyong', hi: 'पाकयोंग', or: 'ପାକ୍ୟୋଙ୍ଗ', districtEn: 'Pakyong', lat: 27.2414, lon: 88.5979, pincode: '737106' },
  ],
  'Tamil Nadu': [
    { slug: 'chennai', en: 'Chennai', hi: 'चेन्नई', or: 'ଚେନ୍ନାଇ', districtEn: 'Chennai', lat: 13.0827, lon: 80.2707, pincode: '600001' },
    { slug: 'madurai', en: 'Madurai', hi: 'मदुरै', or: 'ମଦୁରାଇ', districtEn: 'Madurai', lat: 9.9252, lon: 78.1198, pincode: '625001' },
    { slug: 'rameswaram', en: 'Rameswaram', hi: 'रामेश्वरम', or: 'ରାମେଶ୍ୱରମ', districtEn: 'Ramanathapuram', lat: 9.2876, lon: 79.3129, pincode: '623526' },
    { slug: 'kanchipuram', en: 'Kanchipuram', hi: 'कांचीपुरम', or: 'କାଞ୍ଚିପୁରମ', districtEn: 'Kanchipuram', lat: 12.8342, lon: 79.7036, pincode: '631501' },
    { slug: 'coimbatore', en: 'Coimbatore', hi: 'कोयंबटूर', or: 'କୋଏମ୍ବାଟୁର', districtEn: 'Coimbatore', lat: 11.0168, lon: 76.9558, pincode: '641001' },
    { slug: 'thanjavur', en: 'Thanjavur', hi: 'तंजावुर', or: 'ତାଞ୍ଜାଭୁର', districtEn: 'Thanjavur', lat: 10.7870, lon: 79.1378, pincode: '613001' },
    { slug: 'kanyakumari', en: 'Kanyakumari', hi: 'कन्याकुमारी', or: 'କନ୍ୟାକୁମାରୀ', districtEn: 'Kanyakumari', lat: 8.0883, lon: 77.5385, pincode: '629702' },
    { slug: 'trichy', en: 'Tiruchirappalli', hi: 'तिरुचिरापल्ली', or: 'ତିରୁଚିରାପଲ୍ଲୀ', districtEn: 'Tiruchirappalli', lat: 10.7905, lon: 78.7047, pincode: '620001' },
  ],
  'Telangana': [
    { slug: 'hyderabad', en: 'Hyderabad', hi: 'हैदराबाद', or: 'ହାଇଦ୍ରାବାଦ', districtEn: 'Hyderabad', lat: 17.3850, lon: 78.4867, pincode: '500001' },
    { slug: 'warangal', en: 'Warangal (Hanumakonda)', hi: 'वारंगल (हनुमकोंडा)', or: 'ୱାରଙ୍ଗଲ (ହନୁମକୋଣ୍ଡା)', districtEn: 'Hanumakonda', lat: 17.9689, lon: 79.5941, pincode: '506001' },
    { slug: 'bhadrachalam', en: 'Bhadrachalam', hi: 'भद्राचलम', or: 'ଭଦ୍ରାଚଳମ', districtEn: 'Bhadradri Kothagudem', lat: 17.6688, lon: 80.8936, pincode: '507111' },
    { slug: 'yadadri', en: 'Yadadri', hi: 'यादाद्रि', or: 'ୟାଦାଦ୍ରି', districtEn: 'Yadadri Bhuvanagiri', lat: 17.5880, lon: 78.9438, pincode: '508115' },
    { slug: 'nizamabad', en: 'Nizamabad', hi: 'निज़ामाबाद', or: 'ନିଜାମାବାଦ', districtEn: 'Nizamabad', lat: 18.6725, lon: 78.0941, pincode: '503001' },
    { slug: 'karimnagar', en: 'Karimnagar', hi: 'करीमनगर', or: 'କରୀମନଗର', districtEn: 'Karimnagar', lat: 18.4386, lon: 79.1288, pincode: '505001' },
    { slug: 'basara', en: 'Basara', hi: 'बासरा', or: 'ବାସରା', districtEn: 'Nirmal', lat: 18.8780, lon: 77.9510, pincode: '504101' },
  ],
  'Tripura': [
    { slug: 'agartala', en: 'Agartala', hi: 'अगरतला', or: 'ଅଗରତାଲା', districtEn: 'West Tripura', lat: 23.8315, lon: 91.2868, pincode: '799001' },
    { slug: 'udaipur_tr', en: 'Udaipur (Tripurasundari)', hi: 'उदयपुर (त्रिपुरसुंदरी)', or: 'ଉଦୟପୁର (ତ୍ରିପୁରସୁନ୍ଦରୀ)', districtEn: 'Gomati', lat: 23.5326, lon: 91.4832, pincode: '799120' },
    { slug: 'unakoti', en: 'Unakoti (Kailashahar)', hi: 'उनाकोटी (कैलाशहर)', or: 'ଉନାକୋଟି (କୈଳାସହର)', districtEn: 'Unakoti', lat: 24.3314, lon: 92.0044, pincode: '799277' },
    { slug: 'dharmanagar', en: 'Dharmanagar', hi: 'धर्मनगर', or: 'ଧର୍ମନଗର', districtEn: 'North Tripura', lat: 24.3712, lon: 92.1642, pincode: '799250' },
    { slug: 'ambassa', en: 'Ambassa', hi: 'अंबासा', or: 'ଅମ୍ବାସା', districtEn: 'Dhalai', lat: 23.9317, lon: 91.8551, pincode: '799289' },
    { slug: 'belonia', en: 'Belonia', hi: 'बेलोनिया', or: 'ବେଲୋନିଆ', districtEn: 'South Tripura', lat: 23.2517, lon: 91.4545, pincode: '799155' },
  ],
  'Uttar Pradesh': [
    { slug: 'varanasi', en: 'Varanasi (Kashi)', hi: 'वाराणसी (काशी)', or: 'ବାରଣାସୀ (କାଶୀ)', districtEn: 'Varanasi', lat: 25.3176, lon: 82.9739, pincode: '221001' },
    { slug: 'ayodhya', en: 'Ayodhya Dham', hi: 'अयोध्या धाम', or: 'ଅଯୋଧ୍ୟା ଧାମ', districtEn: 'Ayodhya', lat: 26.7922, lon: 82.1998, pincode: '224123' },
    { slug: 'prayagraj', en: 'Prayagraj', hi: 'प्रयागराज', or: 'ପ୍ରୟାଗରାଜ', districtEn: 'Prayagraj', lat: 25.4358, lon: 81.8463, pincode: '211001' },
    { slug: 'mathura', en: 'Mathura (Vrindavan)', hi: 'मथुरा (वृंदावन)', or: 'ମଥୁରା (ବୃନ୍ଦାବନ)', districtEn: 'Mathura', lat: 27.4924, lon: 77.6737, pincode: '281001' },
    { slug: 'lucknow', en: 'Lucknow', hi: 'लखनऊ', or: 'ଲକ୍ଷ୍ନୌ', districtEn: 'Lucknow', lat: 26.8467, lon: 80.9462, pincode: '226001' },
    { slug: 'agra', en: 'Agra', hi: 'आगरा', or: 'ଆଗ୍ରା', districtEn: 'Agra', lat: 27.1767, lon: 78.0081, pincode: '282001' },
    { slug: 'gorakhpur', en: 'Gorakhpur', hi: 'गोरखपुर', or: 'ଗୋରଖପୁର', districtEn: 'Gorakhpur', lat: 26.7606, lon: 83.3732, pincode: '273001' },
    { slug: 'kanpur', en: 'Kanpur', hi: 'कानपुर', or: 'କାନପୁର', districtEn: 'Kanpur Nagar', lat: 26.4499, lon: 80.3319, pincode: '208001' },
  ],
  'Uttarakhand': [
    { slug: 'haridwar', en: 'Haridwar', hi: 'हरिद्वार', or: 'ହରିଦ୍ୱାର', districtEn: 'Haridwar', lat: 29.9457, lon: 78.1642, pincode: '249401' },
    { slug: 'rishikesh', en: 'Rishikesh', hi: 'ऋषिकेश', or: 'ଋଷିକେଶ', districtEn: 'Dehradun', lat: 30.0869, lon: 78.2676, pincode: '249201' },
    { slug: 'dehradun', en: 'Dehradun', hi: 'देहरादून', or: 'ଦେହରାଦୁନ', districtEn: 'Dehradun', lat: 30.3165, lon: 78.0322, pincode: '248001' },
    { slug: 'badrinath', en: 'Badrinath', hi: 'बद्रीनाथ', or: 'ବଦ୍ରିନାଥ', districtEn: 'Chamoli', lat: 30.7433, lon: 79.4938, pincode: '246422' },
    { slug: 'kedarnath', en: 'Kedarnath', hi: 'केदारनाथ', or: 'କେଦାରନାଥ', districtEn: 'Rudraprayag', lat: 30.7346, lon: 79.0669, pincode: '246445' },
    { slug: 'nainital', en: 'Nainital', hi: 'नैनीताल', or: 'ନୈନିତାଲ', districtEn: 'Nainital', lat: 29.3919, lon: 79.4542, pincode: '263001' },
    { slug: 'almora', en: 'Almora', hi: 'अल्मोड़ा', or: 'ଅଲମୋଡ଼ା', districtEn: 'Almora', lat: 29.5892, lon: 79.6467, pincode: '263601' },
    { slug: 'gangotri', en: 'Gangotri', hi: 'गंगोत्री', or: 'ଗଙ୍ଗୋତ୍ରୀ', districtEn: 'Uttarkashi', lat: 30.9947, lon: 78.9398, pincode: '249135' },
  ],
  'West Bengal': [
    { slug: 'kolkata', en: 'Kolkata', hi: 'कोलकाता', or: 'କୋଲକାତା', districtEn: 'Kolkata', lat: 22.5726, lon: 88.3639, pincode: '700001' },
    { slug: 'howrah', en: 'Howrah (Belur)', hi: 'हावड़ा (बेलूर)', or: 'ହାୱଡ଼ା (ବେଲୁର)', districtEn: 'Howrah', lat: 22.6326, lon: 88.3563, pincode: '711202' },
    { slug: 'mayapur', en: 'Mayapur (Nadia)', hi: 'मायापुर (नदिया)', or: 'ମାୟାପୁର (ନଦିଆ)', districtEn: 'Nadia', lat: 23.4241, lon: 88.3883, pincode: '741313' },
    { slug: 'tarapith', en: 'Tarapith (Birbhum)', hi: 'तारापीठ (बीरभूम)', or: 'ତାରାପୀଠ (ବୀରଭୂମ)', districtEn: 'Birbhum', lat: 24.1132, lon: 87.7988, pincode: '731233' },
    { slug: 'darjeeling', en: 'Darjeeling', hi: 'दार्जिलिंग', or: 'ଦାର୍ଜିଲିଂ', districtEn: 'Darjeeling', lat: 27.0410, lon: 88.2663, pincode: '734101' },
    { slug: 'siliguri', en: 'Siliguri', hi: 'सिलीगुड़ी', or: 'ସିଲିଗୁଡ଼ି', districtEn: 'Darjeeling', lat: 26.7271, lon: 88.3953, pincode: '734001' },
    { slug: 'gangasagar', en: 'Gangasagar', hi: 'गंगासागर', or: 'ଗଙ୍ଗାସାଗର', districtEn: 'South 24 Parganas', lat: 21.6350, lon: 88.0750, pincode: '743373' },
    { slug: 'digha', en: 'Digha (Medinipur)', hi: 'दीघा (मेदिनीपुर)', or: 'ଦୀଘା (ମେଦିନୀପୁର)', districtEn: 'Purba Medinipur', lat: 21.6266, lon: 87.5074, pincode: '721428' },
  ],
};

const GLOBAL_DIASPORA_QUICK_PLACES: PlaceLocation[] = [
  { id: 'london', name: { en: 'London', hi: 'लंदन', or: 'ଲଣ୍ଡନ' }, state: { en: 'United Kingdom', hi: 'यूनाइटेड किंगडम', or: 'ଯୁକ୍ତରାଜ୍ୟ' }, latitude: 51.5074, longitude: -0.1278, timezone: 0.0 },
  { id: 'new_york', name: { en: 'New York', hi: 'न्यूयॉर्क', or: 'ନ୍ୟୁୟର୍କ' }, state: { en: 'USA', hi: 'अमेरिका', or: 'ଆମେରିକା' }, latitude: 40.7128, longitude: -74.0060, timezone: -5.0 },
  { id: 'dubai', name: { en: 'Dubai', hi: 'दुबई', or: 'ଦୁବାଇ' }, state: { en: 'UAE', hi: 'यूएई', or: 'ୟୁଏଇ' }, latitude: 25.2048, longitude: 55.2708, timezone: 4.0 },
  { id: 'singapore', name: { en: 'Singapore', hi: 'सिंगापुर', or: 'ସିଙ୍ଗाପୁର' }, state: { en: 'Singapore', hi: 'सिंगापुर', or: 'ସିଙ୍ଗାପୁର' }, latitude: 1.3521, longitude: 103.8198, timezone: 8.0 },
  { id: 'sydney', name: { en: 'Sydney', hi: 'सिडनी', or: 'ସିଡନୀ' }, state: { en: 'Australia', hi: 'ऑस्ट्रेलिया', or: 'ଅଷ୍ଟ୍ରେଲିଆ' }, latitude: -33.8688, longitude: 151.2093, timezone: 10.0 },
  { id: 'toronto', name: { en: 'Toronto', hi: 'टोरंटो', or: 'ଟୋରଣ୍ଟୋ' }, state: { en: 'Canada', hi: 'कनाडा', or: 'କାନାଡ଼ା' }, latitude: 43.6532, longitude: -79.3832, timezone: -5.0 },
];

function buildQuickPlace(stateEn: string, seed: QuickHubSeed): PlaceLocation {
  const stateObj = getStateTrilingualName(stateEn);
  const officialDistricts = getDistrictsForStateSync(stateEn);
  const targetDistKey = (seed.districtEn || stripStateSuffix(seed.en, stateObj.en)).toLowerCase();
  const matchedDist = officialDistricts.find((d) => d.en.toLowerCase() === targetDistKey);

  return {
    id: `qp_${seed.slug}`,
    name: { en: seed.en, hi: seed.hi, or: seed.or },
    district: matchedDist
      ? { en: matchedDist.en, hi: matchedDist.hi, or: matchedDist.or }
      : { en: seed.districtEn || seed.en, hi: seed.hi, or: seed.or },
    state: { en: stateObj.en, hi: stateObj.hi, or: stateObj.or },
    latitude: seed.lat,
    longitude: seed.lon,
    timezone: 5.5,
    ...(seed.pincode ? { pincode: seed.pincode } : {}),
  };
}

/**
 * Returns popular cities, district headquarters, and sacred places belonging
 * strictly to `stateEn` (never leaking places from other States/UTs).
 *
 * For non-Indian diaspora anchors (UK, USA, UAE, etc.), returns global diaspora hubs.
 */
export function getPopularQuickPlacesForState(stateEn: string): PlaceLocation[] {
  const canonicalState = getStateTrilingualName(stateEn).en;
  const curatedSeeds = STATE_POPULAR_QUICK_SEEDS[canonicalState] || STATE_POPULAR_QUICK_SEEDS[stateEn];

  if (curatedSeeds && curatedSeeds.length > 0) {
    return curatedSeeds.map((seed) => buildQuickPlace(canonicalState, seed));
  }

  const officialDistricts = getDistrictsForStateSync(canonicalState);
  if (officialDistricts.length > 0) {
    const stateObj = getStateTrilingualName(canonicalState);
    return officialDistricts.slice(0, 8).map((d) => ({
      id: `qp_${d.en.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
      name: { en: d.en, hi: d.hi, or: d.or },
      district: { en: d.en, hi: d.hi, or: d.or },
      state: { en: stateObj.en, hi: stateObj.hi, or: stateObj.or },
      latitude: d.lat,
      longitude: d.lon,
      timezone: 5.5,
    }));
  }

  return GLOBAL_DIASPORA_QUICK_PLACES;
}

export function isOfficialIndianStateSeeded(stateEn: string): boolean {
  const canonicalState = getStateTrilingualName(stateEn).en;
  return Boolean(STATE_POPULAR_QUICK_SEEDS[canonicalState]);
}
