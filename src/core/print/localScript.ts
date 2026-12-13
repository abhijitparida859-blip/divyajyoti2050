// Weekday and month names in the script people read in each state, for the printed calendar.
// Only these fixed words are in the local script; festival names stay in the app's three languages.

export interface LocalScript {
  id: string;
  /** Name of the language in its own script (shown on the switch). */
  name: string;
  /** Sunday … Saturday, short. */
  weekdays: readonly string[];
  /** January … December. */
  months: readonly string[];
}

const w = (s: string) => s.split(' ');

const SCRIPTS = {
  or: { id: 'or', name: 'ଓଡ଼ିଆ', weekdays: w('ରବି ସୋମ ମଙ୍ଗଳ ବୁଧ ଗୁରୁ ଶୁକ୍ର ଶନି'), months: w('ଜାନୁଆରୀ ଫେବୃଆରୀ ମାର୍ଚ୍ଚ ଏପ୍ରିଲ ମେ ଜୁନ୍ ଜୁଲାଇ ଅଗଷ୍ଟ ସେପ୍ଟେମ୍ବର ଅକ୍ଟୋବର ନଭେମ୍ବର ଡିସେମ୍ବର') },
  hi: { id: 'hi', name: 'हिन्दी', weekdays: w('रवि सोम मंगल बुध गुरु शुक्र शनि'), months: w('जनवरी फ़रवरी मार्च अप्रैल मई जून जुलाई अगस्त सितंबर अक्टूबर नवंबर दिसंबर') },
  bn: { id: 'bn', name: 'বাংলা', weekdays: w('রবি সোম মঙ্গল বুধ বৃহস্পতি শুক্র শনি'), months: w('জানুয়ারি ফেব্রুয়ারি মার্চ এপ্রিল মে জুন জুলাই আগস্ট সেপ্টেম্বর অক্টোবর নভেম্বর ডিসেম্বর') },
  as: { id: 'as', name: 'অসমীয়া', weekdays: w('দেও সোম মঙ্গল বুধ বৃহস্পতি শুক্ৰ শনি'), months: w('জানুৱাৰী ফেব্ৰুৱাৰী মাৰ্চ এপ্ৰিল মে জুন জুলাই আগষ্ট ছেপ্টেম্বৰ অক্টোবৰ নৱেম্বৰ ডিচেম্বৰ') },
  ta: { id: 'ta', name: 'தமிழ்', weekdays: w('ஞாயிறு திங்கள் செவ்வாய் புதன் வியாழன் வெள்ளி சனி'), months: w('ஜனவரி பிப்ரவரி மார்ச் ஏப்ரல் மே ஜூன் ஜூலை ஆகஸ்ட் செப்டம்பர் அக்டோபர் நவம்பர் டிசம்பர்') },
  te: { id: 'te', name: 'తెలుగు', weekdays: w('ఆది సోమ మంగళ బుధ గురు శుక్ర శని'), months: w('జనవరి ఫిబ్రవరి మార్చి ఏప్రిల్ మే జూన్ జూలై ఆగస్టు సెప్టెంబర్ అక్టోబర్ నవంబర్ డిసెంబర్') },
  kn: { id: 'kn', name: 'ಕನ್ನಡ', weekdays: w('ಭಾನು ಸೋಮ ಮಂಗಳ ಬುಧ ಗುರು ಶುಕ್ರ ಶನಿ'), months: w('ಜನವರಿ ಫೆಬ್ರವರಿ ಮಾರ್ಚ್ ಏಪ್ರಿಲ್ ಮೇ ಜೂನ್ ಜುಲೈ ಆಗಸ್ಟ್ ಸೆಪ್ಟೆಂಬರ್ ಅಕ್ಟೋಬರ್ ನವೆಂಬರ್ ಡಿಸೆಂಬರ್') },
  ml: { id: 'ml', name: 'മലയാളം', weekdays: w('ഞായർ തിങ്കൾ ചൊവ്വ ബുധൻ വ്യാഴം വെള്ളി ശനി'), months: w('ജനുവരി ഫെബ്രുവരി മാർച്ച് ഏപ്രിൽ മേയ് ജൂൺ ജൂലൈ ഓഗസ്റ്റ് സെപ്റ്റംബർ ഒക്ടോബർ നവംബർ ഡിസംബർ') },
  mr: { id: 'mr', name: 'मराठी', weekdays: w('रवि सोम मंगळ बुध गुरु शुक्र शनि'), months: w('जानेवारी फेब्रुवारी मार्च एप्रिल मे जून जुलै ऑगस्ट सप्टेंबर ऑक्टोबर नोव्हेंबर डिसेंबर') },
  gu: { id: 'gu', name: 'ગુજરાતી', weekdays: w('રવિ સોમ મંગળ બુધ ગુરુ શુક્ર શનિ'), months: w('જાન્યુઆરી ફેબ્રુઆરી માર્ચ એપ્રિલ મે જૂન જુલાઈ ઑગસ્ટ સપ્ટેમ્બર ઑક્ટોબર નવેમ્બર ડિસેમ્બર') },
  pa: { id: 'pa', name: 'ਪੰਜਾਬੀ', weekdays: w('ਐਤ ਸੋਮ ਮੰਗਲ ਬੁੱਧ ਵੀਰ ਸ਼ੁੱਕਰ ਸ਼ਨੀ'), months: w('ਜਨਵਰੀ ਫ਼ਰਵਰੀ ਮਾਰਚ ਅਪ੍ਰੈਲ ਮਈ ਜੂਨ ਜੁਲਾਈ ਅਗਸਤ ਸਤੰਬਰ ਅਕਤੂਬਰ ਨਵੰਬਰ ਦਸੰਬਰ') },
} as const satisfies Record<string, LocalScript>;

const HINDI_STATES = new Set([
  'Uttar Pradesh', 'Bihar', 'Madhya Pradesh', 'Rajasthan', 'Jharkhand', 'Chhattisgarh', 'Uttarakhand', 'Haryana', 'Himachal Pradesh', 'Delhi', 'Chandigarh',
]);
const BY_STATE: Record<string, keyof typeof SCRIPTS> = {
  Odisha: 'or', 'West Bengal': 'bn', Tripura: 'bn', Assam: 'as', 'Tamil Nadu': 'ta', Puducherry: 'ta',
  'Andhra Pradesh': 'te', Telangana: 'te', Karnataka: 'kn', Kerala: 'ml', Lakshadweep: 'ml',
  Maharashtra: 'mr', Gujarat: 'gu', 'Dadra and Nagar Haveli and Daman and Diu': 'gu', Punjab: 'pa',
};

/** The state's own script, or null where the app's language already uses it or the state has no single one. */
export function localScriptFor(stateEn: string, language: 'or' | 'hi' | 'en'): LocalScript | null {
  const id = BY_STATE[stateEn] ?? (HINDI_STATES.has(stateEn) ? 'hi' : null);
  if (!id || id === language) return null;
  return SCRIPTS[id];
}
