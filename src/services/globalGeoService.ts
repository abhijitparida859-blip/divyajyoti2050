/**
 * 100% Offline Geographic Search & Haversine Reverse Lookup Service
 * Powered strictly by curated in-app Odisha, India & Global Coordinate Databases.
 * 100% Offline Engine — Zero external third-party geocoding or weather APIs.
 */

import {
  ODISHA_COMPREHENSIVE_LOCATIONS,
  getSavedCustomLocations,
  PlaceLocation,
} from '../core/jataka/odisha_geography_db';
import { INDIAN_CITIES } from '../core/jataka/cities_db';
import {
  ALL_30_ODISHA_DISTRICTS,
  calculateHaversineDistanceKm,
} from '../core/geo/mobileLocationService';
import {
  findNearestPanIndiaLocationAsync,
  searchPanIndiaOfflineAsync,
} from '../core/geo/indiaOfflineSearch';

export interface GeoSearchResult {
  id: string;
  name: string;
  fullName: string;
  lat: number;
  lon: number;
  type: string;
  category: 'temple' | 'city' | 'village' | 'landmark' | 'address';
  address?: {
    village?: string;
    suburb?: string;
    city?: string;
    state?: string;
    country?: string;
  };
}

interface OfflineGeoEntry {
  id: string;
  nameOr: string;
  nameHi: string;
  nameEn: string;
  fullOr: string;
  fullHi: string;
  fullEn: string;
  lat: number;
  lon: number;
  type: string;
  category: GeoSearchResult['category'];
  keywords: string;
  city?: string;
  stateOr?: string;
  stateHi?: string;
  stateEn?: string;
  country?: string;
}

const SACRED_AND_WORLD_LANDMARKS: OfflineGeoEntry[] = [
  {
    id: 'local_kashi',
    nameOr: 'କାଶୀ ବିଶ୍ୱନାଥ (ବାରଣାସୀ)',
    nameHi: 'काशी विश्वनाथ (वाराणसी)',
    nameEn: 'Kashi Vishwanath (Varanasi)',
    fullOr: 'ଶ୍ରୀ କାଶୀ ବିଶ୍ୱନାଥ ମନ୍ଦିର, ବାରଣାସୀ, ଉତ୍ତରପ୍ରଦେଶ, ଭାରତ',
    fullHi: 'श्री काशी विश्वनाथ मंदिर, वाराणसी, उत्तर प्रदेश, भारत',
    fullEn: 'Shri Kashi Vishwanath Temple, Varanasi, Uttar Pradesh, India',
    lat: 25.3109,
    lon: 83.0107,
    type: 'place_of_worship',
    category: 'temple',
    keywords: 'kashi vishwanath varanasi banaras କାଶୀ ବାରଣାସୀ काशी वाराणसी 221001',
    city: 'Varanasi',
    stateOr: 'ଉତ୍ତରପ୍ରଦେଶ',
    stateHi: 'उत्तर प्रदेश',
    stateEn: 'Uttar Pradesh',
    country: 'India',
  },
  {
    id: 'local_tirupati',
    nameOr: 'ତିରୁପତି ବାଲାଜୀ (ତିରୁମାଳା)',
    nameHi: 'तिरुपति बालाजी (तिरुमला)',
    nameEn: 'Tirupati Balaji (Tirumala)',
    fullOr: 'ଶ୍ରୀ ଭେଙ୍କଟେଶ୍ୱର ସ୍ୱାମୀ ମନ୍ଦିର, ତିରୁମାଳା, ଆନ୍ଧ୍ରପ୍ରଦେଶ, ଭାରତ',
    fullHi: 'श्री वेंकटेश्वर स्वामी मंदिर, तिरुमला, आंध्र प्रदेश, भारत',
    fullEn: 'Sri Venkateswara Swamy Temple, Tirumala, Andhra Pradesh, India',
    lat: 13.6833,
    lon: 79.3472,
    type: 'place_of_worship',
    category: 'temple',
    keywords: 'tirupati balaji tirumala venkateswara ତିରୁପତି ବାଲାଜୀ तिरुपति बालाजी 517504',
    city: 'Tirupati',
    stateOr: 'ଆନ୍ଧ୍ରପ୍ରଦେଶ',
    stateHi: 'आंध्र प्रदेश',
    stateEn: 'Andhra Pradesh',
    country: 'India',
  },
  {
    id: 'local_kedarnath',
    nameOr: 'କେଦାରନାଥ ଧାମ',
    nameHi: 'केदारनाथ धाम',
    nameEn: 'Kedarnath Dham',
    fullOr: 'ଶ୍ରୀ କେଦାରନାଥ ଜ୍ୟୋତିର୍ଲିଙ୍ଗ, ରୁଦ୍ରପ୍ରୟାଗ, ଉତ୍ତରାଖଣ୍ଡ, ଭାରତ',
    fullHi: 'श्री केदारनाथ ज्योतिर्लिंग, रुद्रप्रयाग, उत्तराखंड, भारत',
    fullEn: 'Shri Kedarnath Temple, Rudraprayag, Uttarakhand, India',
    lat: 30.7352,
    lon: 79.0669,
    type: 'place_of_worship',
    category: 'temple',
    keywords: 'kedarnath rudraprayag char dham କେଦାରନାଥ केदारनाथ 246445',
    city: 'Kedarnath',
    stateOr: 'ଉତ୍ତରାଖଣ୍ଡ',
    stateHi: 'उत्तराखंड',
    stateEn: 'Uttarakhand',
    country: 'India',
  },
  {
    id: 'local_badrinath',
    nameOr: 'ବଦ୍ରିନାଥ ଧାମ',
    nameHi: 'बद्रीनाथ धाम',
    nameEn: 'Badrinath Dham',
    fullOr: 'ଶ୍ରୀ ବଦ୍ରିନାଥ ମନ୍ଦିର, ଚମୋଲି, ଉତ୍ତରାଖଣ୍ଡ, ଭାରତ',
    fullHi: 'श्री बद्रीनाथ मंदिर, चमोली, उत्तराखंड, भारत',
    fullEn: 'Shri Badrinath Temple, Chamoli, Uttarakhand, India',
    lat: 30.7433,
    lon: 79.4938,
    type: 'place_of_worship',
    category: 'temple',
    keywords: 'badrinath char dham chamoli ବଦ୍ରିନାଥ बद्रीनाथ 246422',
    city: 'Badrinath',
    stateOr: 'ଉତ୍ତରାଖଣ୍ଡ',
    stateHi: 'उत्तराखंड',
    stateEn: 'Uttarakhand',
    country: 'India',
  },
  {
    id: 'local_rameswaram',
    nameOr: 'ରାମେଶ୍ୱରମ ମନ୍ଦିର',
    nameHi: 'रामेश्वरम मंदिर',
    nameEn: 'Rameswaram Temple',
    fullOr: 'ଶ୍ରୀ ରାମନାଥସ୍ୱାମୀ ମନ୍ଦିର, ରାମେଶ୍ୱରମ, ତାମିଲନାଡୁ, ଭାରତ',
    fullHi: 'श्री रामनाथस्वामी मंदिर, रामेश्वरम, तमिलनाडु, भारत',
    fullEn: 'Ramanathaswamy Temple, Rameswaram, Tamil Nadu, India',
    lat: 9.2881,
    lon: 79.3174,
    type: 'place_of_worship',
    category: 'temple',
    keywords: 'rameswaram ramanathaswamy char dham ରାମେଶ୍ୱରମ रामेश्वरम 623526',
    city: 'Rameswaram',
    stateOr: 'ତାମିଲନାଡୁ',
    stateHi: 'तमिलनाडु',
    stateEn: 'Tamil Nadu',
    country: 'India',
  },
  {
    id: 'local_dwarka',
    nameOr: 'ଦ୍ୱାରକାଧୀଶ ମନ୍ଦିର',
    nameHi: 'द्वारकाधीश मंदिर',
    nameEn: 'Dwarkadhish Temple',
    fullOr: 'ଶ୍ରୀ ଦ୍ୱାରକାଧୀଶ ମନ୍ଦିର, ଦ୍ୱାରକା, ଗୁଜରାଟ, ଭାରତ',
    fullHi: 'श्री द्वारकाधीश मंदिर, द्वारका, गुजरात, भारत',
    fullEn: 'Dwarkadhish Temple, Dwarka, Gujarat, India',
    lat: 22.2376,
    lon: 68.9674,
    type: 'place_of_worship',
    category: 'temple',
    keywords: 'dwarka dwarkadhish krishna ଦ୍ୱାରକା द्वारका 361335',
    city: 'Dwarka',
    stateOr: 'ଗୁଜରାଟ',
    stateHi: 'गुजरात',
    stateEn: 'Gujarat',
    country: 'India',
  },
  {
    id: 'local_somnath',
    nameOr: 'ସୋମନାଥ ଜ୍ୟୋତିର୍ଲିଙ୍ଗ',
    nameHi: 'सोमनाथ ज्योतिर्लिंग',
    nameEn: 'Somnath Jyotirlinga',
    fullOr: 'ଶ୍ରୀ ସୋମନାଥ ମନ୍ଦିର, ପ୍ରଭାସ ପାଟନ, ଗୁଜରାଟ, ଭାରତ',
    fullHi: 'श्री सोमनाथ मंदिर, प्रभास पाटन, गुजरात, भारत',
    fullEn: 'Shree Somnath Jyotirlinga, Prabhas Patan, Gujarat, India',
    lat: 20.8880,
    lon: 70.4012,
    type: 'place_of_worship',
    category: 'temple',
    keywords: 'somnath jyotirlinga gujarat ସୋମନାଥ सोमनाथ 362268',
    city: 'Veraval',
    stateOr: 'ଗୁଜରାଟ',
    stateHi: 'गुजरात',
    stateEn: 'Gujarat',
    country: 'India',
  },
  {
    id: 'local_ayodhya',
    nameOr: 'ଅଯୋଧ୍ୟା ରାମ ମନ୍ଦିର',
    nameHi: 'अयोध्या राम मंदिर',
    nameEn: 'Ayodhya Ram Mandir',
    fullOr: 'ଶ୍ରୀ ରାମ ଜନ୍ମଭୂମି ମନ୍ଦିର, ଅଯୋଧ୍ୟା, ଉତ୍ତରପ୍ରଦେଶ, ଭାରତ',
    fullHi: 'श्री राम जन्मभूमि मंदिर, अयोध्या, उत्तर प्रदेश, भारत',
    fullEn: 'Shri Ram Janmabhoomi, Ayodhya, Uttar Pradesh, India',
    lat: 26.7956,
    lon: 82.1944,
    type: 'place_of_worship',
    category: 'temple',
    keywords: 'ayodhya ram mandir janmabhoomi ଅଯୋଧ୍ୟା ରାମ अयोध्या राम 224123',
    city: 'Ayodhya',
    stateOr: 'ଉତ୍ତରପ୍ରଦେଶ',
    stateHi: 'उत्तर प्रदेश',
    stateEn: 'Uttar Pradesh',
    country: 'India',
  },
  {
    id: 'local_ujjain',
    nameOr: 'ଉଜ୍ଜୟିନୀ ମହାକାଳେଶ୍ୱର',
    nameHi: 'उज्जैन महाकालेश्वर',
    nameEn: 'Ujjain Mahakaleshwar',
    fullOr: 'ଶ୍ରୀ ମହାକାଳେଶ୍ୱର ଜ୍ୟୋତିର୍ଲିଙ୍ଗ, ଉଜ୍ଜୟିନୀ, ମଧ୍ୟପ୍ରଦେଶ, ଭାରତ',
    fullHi: 'श्री महाकालेश्वर ज्योतिर्लिंग, उज्जैन, मध्य प्रदेश, भारत',
    fullEn: 'Mahakaleshwar Jyotirlinga, Ujjain, Madhya Pradesh, India',
    lat: 23.1828,
    lon: 75.7682,
    type: 'place_of_worship',
    category: 'temple',
    keywords: 'ujjain mahakal mahakaleshwar prime meridian ଉଜ୍ଜୟିନୀ उज्जैन महाकाल 456001',
    city: 'Ujjain',
    stateOr: 'ମଧ୍ୟପ୍ରଦେଶ',
    stateHi: 'मध्य प्रदेश',
    stateEn: 'Madhya Pradesh',
    country: 'India',
  },
  {
    id: 'local_everest',
    nameOr: 'ମାଉଣ୍ଟ ଏଭରେଷ୍ଟ (ସାଗରମାଥା)',
    nameHi: 'माउंट एवरेस्ट (सागरमाथा)',
    nameEn: 'Mount Everest (Sagarmatha)',
    fullOr: 'ମାଉଣ୍ଟ ଏଭରେଷ୍ଟ ଶିଖର, ହିମାଳୟ, ନେପାଳ',
    fullHi: 'माउंट एवरेस्ट शिखर, हिमालय, नेपाल',
    fullEn: 'Mount Everest Peak, Himalayas, Nepal',
    lat: 27.9881,
    lon: 86.9250,
    type: 'peak',
    category: 'landmark',
    keywords: 'mount everest sagarmatha himalaya nepal ଏଭରେଷ୍ଟ एवरेस्ट',
    city: 'Solukhumbu',
    stateOr: 'ନେପାଳ',
    stateHi: 'नेपाल',
    stateEn: 'Nepal',
    country: 'Nepal',
  },
  {
    id: 'local_greenwich',
    nameOr: 'ଗ୍ରୀନୱିଚ୍ ପ୍ରାଇମ୍ ମେରିଡିଆନ୍',
    nameHi: 'ग्रीनविच प्राइम मेरिडियन',
    nameEn: 'Greenwich Prime Meridian (0°)',
    fullOr: 'ରୟାଲ୍ ଅବଜରଭେଟୋରୀ ଗ୍ରୀନୱିଚ୍, ଲଣ୍ଡନ, ଯୁକ୍ତରାଜ୍ୟ',
    fullHi: 'रॉयल वेधशाला ग्रीनविच, लंदन, यूनाइटेड किंगडम',
    fullEn: 'Royal Observatory Greenwich, London, United Kingdom',
    lat: 51.4769,
    lon: 0.0005,
    type: 'landmark',
    category: 'landmark',
    keywords: 'greenwich london prime meridian gmt utc uk ଗ୍ରୀନୱିଚ୍ ଲଣ୍ଡନ ग्रीनविच लंदन',
    city: 'London',
    stateOr: 'ଯୁକ୍ତରାଜ୍ୟ',
    stateHi: 'यूनाइटेड किंगडम',
    stateEn: 'United Kingdom',
    country: 'United Kingdom',
  },
  {
    id: 'local_ksc',
    nameOr: 'NASA କେନେଡି ସ୍ପେସ୍ ସେଣ୍ଟର',
    nameHi: 'NASA कैनेडी स्पेस सेंटर',
    nameEn: 'NASA Kennedy Space Center',
    fullOr: 'କେପ୍ କାନାଭେରାଲ୍, ଫ୍ଲୋରିଡା, ଆମେରିକା',
    fullHi: 'केप कैनावेरल, फ्लोरिडा, अमेरिका',
    fullEn: 'Cape Canaveral, Florida, USA',
    lat: 28.5729,
    lon: -80.6490,
    type: 'landmark',
    category: 'landmark',
    keywords: 'nasa kennedy space center cape canaveral florida usa କେନେଡି केनेडी',
    city: 'Merritt Island',
    stateOr: 'ଆମେରିକା',
    stateHi: 'अमेरिका',
    stateEn: 'USA',
    country: 'USA',
  },
  {
    id: 'local_tokyo',
    nameOr: 'ଟୋକିଓ',
    nameHi: 'टोक्यो',
    nameEn: 'Tokyo',
    fullOr: 'ଟୋକିଓ, ଜାପାନ',
    fullHi: 'टोक्यो, जापान',
    fullEn: 'Tokyo, Japan',
    lat: 35.6762,
    lon: 139.6503,
    type: 'city',
    category: 'city',
    keywords: 'tokyo japan ଟୋକିଓ ଜାପାନ टोक्यो जापान',
    city: 'Tokyo',
    stateOr: 'ଜାପାନ',
    stateHi: 'जापान',
    stateEn: 'Japan',
    country: 'Japan',
  },
];

function placeToOfflineEntry(loc: PlaceLocation, prefix: string): OfflineGeoEntry {
  const distOr = loc.district?.or || '';
  const distHi = loc.district?.hi || '';
  const distEn = loc.district?.en || '';
  const stOr = loc.state.or || '';
  const stHi = loc.state.hi || '';
  const stEn = loc.state.en || '';
  const isTemple = /temple|kshetra|peetha|dham|sarala|tarini|linga|mandir|ମନ୍ଦିର|କ୍ଷେତ୍ର|ଧାମ|मंदिर/i.test(
    loc.name.en + ' ' + loc.name.or
  );
  return {
    id: `${prefix}_${loc.id}`,
    nameOr: loc.name.or,
    nameHi: loc.name.hi,
    nameEn: loc.name.en,
    fullOr: [loc.name.or, distOr, stOr, loc.pincode ? `PIN ${loc.pincode}` : ''].filter(Boolean).join(', '),
    fullHi: [loc.name.hi, distHi, stHi, loc.pincode ? `PIN ${loc.pincode}` : ''].filter(Boolean).join(', '),
    fullEn: [loc.name.en, distEn, stEn, loc.pincode ? `PIN ${loc.pincode}` : ''].filter(Boolean).join(', '),
    lat: loc.latitude,
    lon: loc.longitude,
    type: isTemple ? 'place_of_worship' : 'city',
    category: isTemple ? 'temple' : 'city',
    keywords: [
      loc.id,
      loc.name.en,
      loc.name.or,
      loc.name.hi,
      distEn,
      distHi,
      distOr,
      stEn,
      stHi,
      stOr,
      loc.pincode || '',
    ]
      .join(' ')
      .toLowerCase(),
    city: loc.name.en,
    stateOr: stOr,
    stateHi: stHi,
    stateEn: stEn,
    country: /UK|USA|UAE|Singapore|Australia|Canada|Nepal/i.test(stEn) ? stEn : 'India',
  };
}

function getUnifiedOfflineCatalog(): OfflineGeoEntry[] {
  const entries: OfflineGeoEntry[] = [];
  const pushUnique = (candidate: OfflineGeoEntry) => {
    const dup = entries.some(
      existing =>
        Math.abs(existing.lat - candidate.lat) < 0.015 &&
        Math.abs(existing.lon - candidate.lon) < 0.015 &&
        existing.nameEn.toLowerCase() === candidate.nameEn.toLowerCase()
    );
    if (!dup) entries.push(candidate);
  };

  for (const loc of getSavedCustomLocations()) {
    pushUnique(placeToOfflineEntry(loc, 'custom'));
  }
  for (const loc of ODISHA_COMPREHENSIVE_LOCATIONS) {
    pushUnique(placeToOfflineEntry(loc, 'od'));
  }
  for (const city of INDIAN_CITIES) {
    pushUnique(
      placeToOfflineEntry(
        {
          id: city.id,
          name: city.name,
          state: city.state,
          latitude: city.latitude,
          longitude: city.longitude,
          timezone: city.timezone,
        },
        'in'
      )
    );
  }
  for (const d of ALL_30_ODISHA_DISTRICTS) {
    pushUnique({
      id: `dist_${d.id}`,
      nameOr: d.nameOr,
      nameHi: d.nameHi,
      nameEn: d.nameEn,
      fullOr: `${d.nameOr}, ${d.districtOr}`,
      fullHi: `${d.nameHi}, ${d.districtOr}`,
      fullEn: `${d.nameEn}, India`,
      lat: d.lat,
      lon: d.lon,
      type: 'city',
      category: 'city',
      keywords: `${d.id} ${d.nameEn} ${d.nameHi} ${d.nameOr} ${d.districtOr}`.toLowerCase(),
      city: d.nameEn,
      stateOr: 'ଓଡ଼ିଶା',
      stateHi: 'ओडिशा',
      stateEn: 'Odisha',
      country: 'India',
    });
  }
  for (const lm of SACRED_AND_WORLD_LANDMARKS) {
    pushUnique(lm);
  }

  return entries;
}

function normalizeDigits(str: string): string {
  return str
    .replace(/[୦-୯]/g, ch => String(ch.charCodeAt(0) - 0x0b66))
    .replace(/[०-९]/g, ch => String(ch.charCodeAt(0) - 0x0966));
}

function entryToGeoResult(entry: OfflineGeoEntry, language: string): GeoSearchResult {
  const name = language === 'or' ? entry.nameOr : language === 'hi' ? entry.nameHi : entry.nameEn;
  const fullName = language === 'or' ? entry.fullOr : language === 'hi' ? entry.fullHi : entry.fullEn;
  const state = language === 'or' ? entry.stateOr : language === 'hi' ? entry.stateHi : entry.stateEn;

  return {
    id: entry.id,
    name,
    fullName,
    lat: entry.lat,
    lon: entry.lon,
    type: entry.type,
    category: entry.category,
    address: {
      city: entry.city || entry.nameEn,
      state: state || entry.stateEn,
      country: entry.country || 'India',
    },
  };
}

function placeToGeoSearchResult(loc: PlaceLocation, language: string): GeoSearchResult {
  const name = language === 'or' ? loc.name.or : language === 'hi' ? loc.name.hi : loc.name.en;
  const dist = loc.district
    ? (language === 'or' ? loc.district.or : language === 'hi' ? loc.district.hi : loc.district.en)
    : '';
  const state = language === 'or' ? loc.state.or : language === 'hi' ? loc.state.hi : loc.state.en;
  const isWorld = loc.id.startsWith('world_');
  const fullName = [name, dist, state, loc.pincode ? `PIN ${loc.pincode}` : ''].filter(Boolean).join(', ');
  return {
    id: loc.id,
    name,
    fullName,
    lat: loc.latitude,
    lon: loc.longitude,
    type: loc.pincode ? 'postal_locality' : 'city',
    category: loc.pincode && !loc.id.startsWith('incity_') ? 'village' : 'city',
    address: {
      city: loc.name.en,
      state: state || loc.state.en,
      country: isWorld ? loc.state.en : 'India',
    },
  };
}

// 1. 100% Offline Pan-India & Global Location Search
export async function searchGlobalLocations(
  query: string,
  language: string = 'or'
): Promise<GeoSearchResult[]> {
  const cleanQuery = normalizeDigits(query.trim()).toLowerCase();
  if (!cleanQuery || cleanQuery.length < 2) return [];

  const catalog = getUnifiedOfflineCatalog();
  const scored: { entry: OfflineGeoEntry; score: number }[] = [];

  for (const entry of catalog) {
    const enLow = entry.nameEn.toLowerCase();
    const startsMatch =
      enLow.startsWith(cleanQuery) ||
      entry.nameOr.toLowerCase().startsWith(cleanQuery) ||
      entry.nameHi.toLowerCase().startsWith(cleanQuery);
    const containsMatch = entry.keywords.includes(cleanQuery);

    if (startsMatch || containsMatch) {
      scored.push({
        entry,
        score: startsMatch ? 2 : 1,
      });
    }
  }

  scored.sort((a, b) => b.score - a.score);

  const deduped: GeoSearchResult[] = [];
  for (const { entry } of scored) {
    const duplicate = deduped.some(
      m => Math.abs(m.lat - entry.lat) < 0.02 && Math.abs(m.lon - entry.lon) < 0.02
    );
    if (!duplicate) {
      deduped.push(entryToGeoResult(entry, language));
    }
    if (deduped.length >= 10) break;
  }

  try {
    const panHits = await searchPanIndiaOfflineAsync(query, 15);
    for (const loc of panHits) {
      const duplicate = deduped.some(
        m => Math.abs(m.lat - loc.latitude) < 0.02 && Math.abs(m.lon - loc.longitude) < 0.02
      );
      if (!duplicate) {
        deduped.push(placeToGeoSearchResult(loc, language));
      }
      if (deduped.length >= 15) break;
    }
  } catch {
    /* keep curated offline hits if pan-india chunk unavailable */
  }

  return deduped;
}

// 2. 100% Offline Haversine Reverse Geocoding across Pan-India + Global Index (Zero External Network Calls)
export async function reverseGeocodeCoord(
  lat: number,
  lon: number,
  language: string = 'or'
): Promise<string> {
  const catalog = getUnifiedOfflineCatalog();
  let nearest: OfflineGeoEntry | null = null;
  let minDistKm = Infinity;

  for (const entry of catalog) {
    const d = calculateHaversineDistanceKm(lat, lon, entry.lat, entry.lon);
    if (d < minDistKm) {
      minDistKm = d;
      nearest = entry;
    }
  }

  let panName = '';
  let panState = '';
  let panDistKm = Infinity;
  try {
    const pan = await findNearestPanIndiaLocationAsync(lat, lon);
    panDistKm = pan.distanceKm;
    panName =
      language === 'or'
        ? pan.place.name.or
        : language === 'hi'
        ? pan.place.name.hi
        : pan.place.name.en;
    panState =
      language === 'or'
        ? pan.place.state.or
        : language === 'hi'
        ? pan.place.state.hi
        : pan.place.state.en;
  } catch {
    /* fallback to curated catalog */
  }

  const usePan = panDistKm < minDistKm && panName;
  const bestDist = usePan ? panDistKm : minDistKm;
  const bestName = usePan
    ? panName
    : nearest
    ? (language === 'or' ? nearest.nameOr : language === 'hi' ? nearest.nameHi : nearest.nameEn)
    : '';
  const bestState = usePan
    ? panState
    : nearest
    ? (language === 'or' ? nearest.stateOr : language === 'hi' ? nearest.stateHi : nearest.stateEn)
    : '';

  if (bestName && bestDist <= 5) {
    return bestState ? `${bestName}, ${bestState}` : bestName;
  }

  if (bestName && bestDist <= 40) {
    const roundedKm = Math.max(1, Math.round(bestDist));
    if (language === 'or') return `${bestName} ନିକଟସ୍ଥ (~${roundedKm} କି.ମି.)`;
    if (language === 'hi') return `${bestName} के पास (~${roundedKm} किमी)`;
    return `Near ${bestName} (~${roundedKm} km)`;
  }

  const latHem = lat >= 0 ? 'N' : 'S';
  const lonHem = lon >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(4)}° ${latHem}, ${Math.abs(lon).toFixed(4)}° ${lonHem}`;
}
