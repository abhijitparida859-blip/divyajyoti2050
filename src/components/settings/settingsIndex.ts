// The five pages of Settings and every single setting on them, with the everyday words people
// search by. When a setting is added to a page, add it here too (settingsPages.test.tsx checks).
import { normalizeQuery } from '../../core/search/appSearch';

import { supportReady } from '../../core/support/support';

export type Tri = { or: string; hi: string; en: string };
export type SettingsPageId = 'place' | 'look' | 'notify' | 'data' | 'help';
export type SettingId =
  | 'language'
  | 'city'
  | 'tradition'
  | 'theme'
  | 'text'
  | 'lens'
  | 'pageTurn'
  | 'threeD'
  | 'widget'
  | 'morning'
  | 'family'
  | 'planner'
  | 'sound'
  | 'profile'
  | 'vault'
  | 'purchases'
  | 'acharya'
  | 'backup'
  | 'delete'
  | 'tour'
  | 'feedback'
  | 'crash'
  | 'support'
  | 'sources'
  | 'about';

export const SETTINGS_PAGES: ReadonlyArray<{ id: SettingsPageId; tone: 'accent' | 'warm' | 'info' | 'good' | 'plum'; title: Tri }> = [
  { id: 'place', tone: 'info', title: { or: 'ଭାଷା ଓ ସହର', hi: 'भाषा और शहर', en: 'Language and city' } },
  { id: 'look', tone: 'plum', title: { or: 'ରଙ୍ଗ ଓ ଅକ୍ଷର', hi: 'रंग और अक्षर', en: 'Colours and text' } },
  { id: 'notify', tone: 'warm', title: { or: 'ସୂଚନା', hi: 'सूचनाएँ', en: 'Notifications' } },
  { id: 'data', tone: 'good', title: { or: 'ଖାତା ଓ ବ୍ୟାକଅପ୍', hi: 'खाता और बैकअप', en: 'Account and backup' } },
  { id: 'help', tone: 'accent', title: { or: 'ସାହାଯ୍ୟ ଓ ପରିଚୟ', hi: 'मदद और परिचय', en: 'Help and about' } },
];

export interface SettingEntry {
  id: SettingId;
  page: SettingsPageId;
  label: Tri;
  keys: string;
}

export const SETTING_ENTRIES: ReadonlyArray<SettingEntry> = [
  { id: 'language', page: 'place', label: { or: 'ଭାଷା', hi: 'भाषा', en: 'Language' }, keys: 'bhasha language hindi odia english lang badle change हिंदी उड़िया अंग्रेज़ी बदलें ହିନ୍ଦୀ ଇଂରାଜୀ ବଦଳାନ୍ତୁ' },
  { id: 'city', page: 'place', label: { or: 'ମୋ ସହର', hi: 'मेरा शहर', en: 'My city' }, keys: 'city sheher shahar location jagah gaon village district jila gps place जगह स्थान लोकेशन गाँव ज़िला जीपीएस पिनकोड ସ୍ଥାନ ଜାଗା ଗାଁ ଗ୍ରାମ ଜିଲ୍ଲା ଲୋକେସନ pin pincode' },
  { id: 'tradition', page: 'place', label: { or: 'ପଞ୍ଚାଙ୍ଗ ପଦ୍ଧତି', hi: 'पंचांग पद्धति', en: 'Panchang tradition' }, keys: 'panchang panji paddhati tradition rajya state amanta purnimanta tamil राज्य तमिल पंजी ପାଞ୍ଜି ରାଜ୍ୟ' },
  { id: 'theme', page: 'look', label: { or: 'ରଙ୍ଗ', hi: 'रंग', en: 'Colour theme' }, keys: 'rang colour color theme dark light kala safed background थीम कलर डार्क लाइट काला सफ़ेद ଥିମ୍ କଳା ଧଳା ଡାର୍କ ଲାଇଟ mode raat' },
  { id: 'text', page: 'look', label: { or: 'ଅକ୍ଷର ଆକାର', hi: 'अक्षर का आकार', en: 'Text size' }, keys: 'akshar text font size bada chhota letters likhai फ़ॉन्ट बड़ा छोटा लिखावट टेक्स्ट ଫଣ୍ଟ ବଡ଼ ଛୋଟ ଲେଖା' },
  { id: 'lens', page: 'look', label: { or: 'ଜୁମ୍ ଲେନ୍ସ', hi: 'ज़ूम लेंस', en: 'Zoom lens' }, keys: 'zoom lens magnify bada karke chashma size चश्मा बड़ा ଚଷମା ବଡ଼' },
  { id: 'pageTurn', page: 'look', label: { or: 'ବହି: ପୃଷ୍ଠା ଓଲଟା ଓ ଶବ୍ଦ', hi: 'किताब: पन्ना पलटना और आवाज़', en: 'Books: page turn and sound' }, keys: 'panna page turn curl speed book kitab pothi awaaz sound volume साउंड पोथी ପୋଥି ସାଉଣ୍ଡ' },
  { id: 'threeD', page: 'look', label: { or: '3D ଓ ଆନିମେସନ୍', hi: '3D और एनिमेशन', en: '3D and animation' }, keys: '3d quality animation lite halka hang slow atak tez fast garam battery गरम बैटरी धीमा अटक हैंग लाइट ଗରମ ବ୍ୟାଟେରୀ ଧୀର ଅଟକ garmi' },
  { id: 'widget', page: 'look', label: { or: 'ହୋମ୍ ସ୍କ୍ରିନ୍ ୱିଜେଟ୍', hi: 'होम स्क्रीन विजेट', en: 'Home screen widget' }, keys: 'widget wijet home screen tithi rahu kaal bina app khole bahar विजेट होम स्क्रीन तिथि राहु काल बाहर ୱିଜେଟ ହୋମ ସ୍କ୍ରିନ ତିଥି ରାହୁ କାଳ ବାହାରେ' },
  { id: 'morning', page: 'notify', label: { or: 'ପ୍ରତି ସକାଳର ସୂଚନା', hi: 'हर सुबह की सूचना', en: 'A note every morning' }, keys: 'subah morning note reminder notification daily roz नोटिफिकेशन रोज़ याद रिमाइंडर ନୋଟିଫିକେସନ ସବୁଦିନ ମନେ yaad' },
  { id: 'family', page: 'notify', label: { or: 'ପରିବାର ତିଥିର ସୂଚନା', hi: 'परिवार की तिथि की सूचना', en: 'Family Tithi reminders' }, keys: 'family parivar tithi birthday shraddha reminder notification नोटिफिकेशन श्राद्ध जन्मदिन याद रिमाइंडर ନୋଟିଫିକେସନ ଶ୍ରାଦ୍ଧ ଜନ୍ମଦିନ ମନେ yaad' },
  { id: 'planner', page: 'notify', label: { or: 'କାମର ଆଲାର୍ମ', hi: 'काम का अलार्म', en: 'Alarms for tasks' }, keys: 'alarm planner kaam todo task प्लानर टाइमर ପ୍ଲାନର' },
  { id: 'sound', page: 'notify', label: { or: 'ସୂଚନା ଧ୍ୱନି', hi: 'सूचना की ध्वनि', en: 'Notification sound' }, keys: 'sound awaaz dhwani ghanti bell ringtone घंटी आवाज़ साउंड रिंगटोन नोटिफिकेशन ଘଣ୍ଟି ଶବ୍ଦ ଆବାଜ ସାଉଣ୍ଡ ରିଙ୍ଗଟୋନ ନୋଟିଫିକେସନ' },
  { id: 'profile', page: 'data', label: { or: 'ମୋ ନାମ ଓ ଫଟୋ', hi: 'मेरा नाम और फ़ोटो', en: 'My name and photo' }, keys: 'naam name photo profile तस्वीर प्रोफ़ाइल ଛବି ପ୍ରୋଫାଇଲ tasveer login' },
  { id: 'vault', page: 'data', label: { or: 'ମୋ କୁଣ୍ଡଳୀ', hi: 'मेरी कुण्डलियाँ', en: 'My Kundalis' }, keys: 'khata account vault kundali saved family parivar कुंडली सेव परिवार ପରିବାର kundli' },
  { id: 'purchases', page: 'data', label: { or: 'ମୋ କ୍ରୟ ଓ ବନ୍ଧୁ', hi: 'मेरी ख़रीद और दोस्त', en: 'Purchases and friends' }, keys: 'purchase kharid restore wapas pro plan price dost friend invite share refer दाम पैसा प्लान शेयर लिंक ଦାମ ପଇସା ପ୍ଲାନ ଶେୟାର link paisa daam' },
  { id: 'acharya', page: 'data', label: { or: 'ଆଚାର୍ଯ୍ୟ ଷ୍ଟୁଡିଓ', hi: 'आचार्य स्टूडियो', en: 'Acharya Studio' }, keys: 'acharya pandit studio card brand पंडित ज्योतिषी कार्ड ପଣ୍ଡିତ ଜ୍ୟୋତିଷ କାର୍ଡ jyotishi' },
  { id: 'backup', page: 'data', label: { or: 'ବ୍ୟାକଅପ୍ (Google Drive)', hi: 'बैकअप (Google Drive)', en: 'Backup (Google Drive)' }, keys: 'backup google drive restore naya phone new phone नया फ़ोन वापस ड्राइव ନୂଆ ଫେରାନ୍ତୁ ଡ୍ରାଇଭ' },
  { id: 'delete', page: 'data', label: { or: 'ଏହି ଫୋନରୁ ସବୁ ଡାଟା ହଟାନ୍ତୁ', hi: 'इस फ़ोन से सारा डेटा हटाएँ', en: 'Delete all data from this phone' }, keys: 'delete data hatao mitao reset erase clear मिटाएँ हटाना हटाओ डिलीट रीसेट ଲିଭାନ୍ତୁ ଡିଲିଟ ରିସେଟ' },
  { id: 'tour', page: 'help', label: { or: 'ଆପ୍ ଗାଇଡ୍ ପୁଣି ଦେଖନ୍ତୁ', hi: 'ऐप गाइड दोबारा देखें', en: 'Show the app guide again' }, keys: 'guide tour help madad sikhna kaise मदद सीखें कैसे ସାହାଯ୍ୟ ଶିଖନ୍ତୁ କିପରି' },
  { id: 'feedback', page: 'help', label: { or: 'ମୂଲ୍ୟାଙ୍କନ ଓ ମତାମତ', hi: 'रेटिंग व सुझाव', en: 'Rate and feedback' }, keys: 'rating review feedback sujhav shikayat complaint contact email शिकायत मदद संपर्क ईमेल ଅଭିଯୋଗ ସାହାଯ୍ୟ ଯୋଗାଯୋଗ ଇମେଲ' },
  { id: 'support', page: 'help', label: { or: 'ଆପ୍‌କୁ ସହଯୋଗ', hi: 'ऐप को सहयोग', en: 'Support the app' }, keys: 'donate donation daan sahyog support tip gift upi दान डोनेशन ଦାନ ଡୋନେସନ' },
  { id: 'crash', page: 'help', label: { or: 'ତ୍ରୁଟି ରିପୋର୍ଟ', hi: 'गड़बड़ी की रिपोर्ट', en: 'Crash reports' }, keys: 'crash report error gadbadi band क्रैश रिपोर्ट କ୍ରାସ' },
  { id: 'about', page: 'help', label: { or: 'ଆପ୍ ବିଷୟରେ ଓ ସୂଚନା', hi: 'ऐप के बारे में व सूचना', en: 'About the app and notes' }, keys: 'about version privacy policy gopniyata niyam disclaimer गोपनीयता प्राइवेसी वर्ज़न संस्करण नियम ଗୋପନୀୟତା ପ୍ରାଇଭେସି ସଂସ୍କରଣ ନିୟମ update' },
  { id: 'sources', page: 'help', label: { or: 'ତଥ୍ୟର ଉତ୍ସ ଓ ଶ୍ରେୟ', hi: 'जानकारी के स्रोत और श्रेय', en: 'Sources and credits' }, keys: 'source srot credit licence license nasa data book kitab pothi granth ai kahan se किताब ग्रंथ कहाँ लाइसेंस ବହି ଗ୍ରନ୍ଥ କେଉଁଠାରୁ ଲାଇସେନ୍ସ' },
];

/** Settings matching the words typed, names before everyday words. Of several words ("bhasha badle")
 *  the settings that know most of them come first. */
export function searchSettings(query: string): SettingEntry[] {
  const q = normalizeQuery(query);
  if (!q) return [];
  const words = query.split(/\s+/).map(normalizeQuery).filter(Boolean);
  const scored = SETTING_ENTRIES.filter((e) => e.id !== 'support' || supportReady()).map((e) => {
    const names = [e.label.or, e.label.hi, e.label.en].map(normalizeQuery);
    const keys = e.keys.split(' ').map(normalizeQuery);
    if (names.some((n) => n.startsWith(q))) return { e, score: 300 };
    if (names.some((n) => n.includes(q))) return { e, score: 200 };
    if (keys.some((k) => k.startsWith(q))) return { e, score: 100 };
    // One letter alone ("a", "o") says nothing
    const known = words.length < 2 ? 0 : words.filter((w) => w.length > 1 && (keys.some((k) => k.startsWith(w)) || names.some((n) => n.includes(w)))).length;
    return { e, score: known };
  });
  const best = Math.max(...scored.map((s) => s.score));
  // Settings that know fewer of the words than the best one only stand in the way
  return scored.filter((s) => s.score > 0 && (best >= 100 || s.score === best)).sort((a, b) => b.score - a.score).map((s) => s.e);
}
