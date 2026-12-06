// ============================================================================
//  DIVYAJYOTI ALL-OCCASION ROYAL WISHES, INVITATIONS & GITA SHLOKA CATALOG
//  • 10 Complete Indian Occasions (Birthday, Luxury Wedding Invite, Anniversary,
//    Festival, Daily Gita Suvichar, Griha Pravesh, Sanskar, Congrats, Shraddhanjali, Daily Panchang)
//  • 5 Luxury Backdrop Themes (Blush Rose Velvet Arch inspired by modern viral cards
//    + Udaipur Palace Jharokha + Cosmic Gold + Sindoor + Temple Emerald)
//  • A default music track per occasion (royalMusicStudio.ts: the app's own
//    tunes or a recorded CC0 track with its source)
//  • 100% Pure Trilingual (Odia, Hindi, English) — Zero Script Leakage, ₹0 Cost
// ============================================================================

export type WishOccasionId =
  | 'panchang'
  | 'gita_suvichar'
  | 'birthday'
  | 'wedding_invite'
  | 'anniversary'
  | 'festival'
  | 'griha_pravesh'
  | 'sanskar_invite'
  | 'congrats'
  | 'shraddhanjali';

export type StatusPosterTheme =
  | 'palace_jharokha'
  | 'blush_rose_royal'
  | 'cosmic_gold'
  | 'sindoor_royal'
  | 'temple_emerald';

export type LangCode = 'or' | 'hi' | 'en';

export interface TrilingualString {
  or: string;
  hi: string;
  en: string;
}

/** Text of the diagonal stamp drawn on locked (not yet unlocked) previews, in the user's language. */
export function getPreviewStampText(lang: LangCode): string {
  return lang === 'or' ? 'ଦିବ୍ୟଜ୍ୟୋତି • ନମୁନା' : lang === 'hi' ? 'दिव्यज्योति • नमूना' : 'DivyaJyoti • Preview';
}

export interface WishOccasionMeta {
  id: WishOccasionId;
  emoji: string;
  label: TrilingualString;
  topMantra: TrilingualString;
  defaultHeadline: TrilingualString;
  defaultBlessing: TrilingualString;
  defaultTheme: StatusPosterTheme;
  defaultTrackId: string;
  isInvitation?: boolean;
  needsCouple?: boolean;
  needsRecipient?: boolean;
  needsVenueTime?: boolean;
  includeDailyGitaDefault?: boolean;
}

export const ROYAL_WISH_OCCASIONS: readonly WishOccasionMeta[] = [
  {
    id: 'panchang',
    emoji: '📅',
    label: { or: 'ଦୈନିକ ପଞ୍ଚାଙ୍ଗ + ଗୀତା', hi: 'दैनिक पंचांग + गीता', en: 'Daily Panchang + Gita' },
    topMantra: {
      or: '॥ ଶ୍ରୀ ଗଣେଶାୟ ନମଃ • ଶୁଭ ଦୈନିକ ପଞ୍ଚାଙ୍ଗ ॥',
      hi: '॥ श्री गणेशाय नमः • आज का पावन पंचांग ॥',
      en: '|| OM SRI GANESHAYA NAMAH • DAILY VEDIC PANCHANG ||',
    },
    defaultHeadline: {
      or: 'ଆଜିର ଶୁଭ ବୈଦିକ ପଞ୍ଚାଙ୍ଗ',
      hi: 'आज का पावन वैदिक पंचांग',
      en: "Today's Sacred Vedic Panchang",
    },
    defaultBlessing: {
      or: 'ଶୁଭ ପ୍ରଭାତ! ଆଜିର ଦିନ ଆପଣଙ୍କ ପାଇଁ ମଙ୍ଗଳମୟ ହେଉ।',
      hi: 'सुप्रभात! आज का दिन आपके लिए सुखद एवं मंगलमय हो।',
      en: 'May this sacred day bring wisdom, health, and abundance.',
    },
    defaultTheme: 'cosmic_gold',
    defaultTrackId: 'bhk_kalimba_relax',
    includeDailyGitaDefault: true,
  },
  {
    id: 'gita_suvichar',
    emoji: '📖',
    label: { or: 'ଦୈନିକ ଗୀତା ଶ୍ଳୋକ', hi: 'दैनिक गीता श्लोक', en: 'Daily Gita Shloka' },
    topMantra: {
      or: '॥ ଶ୍ରୀମଦ୍ଭଗବଦ୍ଗୀତା • ଦୈନିକ ଦିବ୍ୟ ବାର୍ତ୍ତା ॥',
      hi: '॥ श्रीमद्भगवद्गीता • आज का दिव्य श्लोक ॥',
      en: '|| SRIMAD BHAGAVAD GITA • DAILY SACRED VERSE ||',
    },
    defaultHeadline: {
      or: 'ଶୁଭ ପ୍ରଭାତ • ଆଜିର ଗୀତା ଜ୍ଞାନ',
      hi: 'सुप्रभात • आज का पावन गीता ज्ञान',
      en: 'Blessed Morning • Daily Gita Wisdom',
    },
    defaultBlessing: {
      or: 'ଭଗବାନ ଶ୍ରୀକୃଷ୍ଣଙ୍କ ଦିବ୍ୟ ବାଣୀ ଆପଣଙ୍କ ଜୀବନକୁ ଆଲୋକିତ କରୁ।',
      hi: 'भगवान श्रीकृष्ण की पावन वाणी आपके जीवन को आलोकित करे।',
      en: 'May Sri Krishna’s eternal wisdom guide every step today.',
    },
    defaultTheme: 'palace_jharokha',
    defaultTrackId: 'bhk_auspicious_flutes',
    includeDailyGitaDefault: true,
  },
  {
    id: 'birthday',
    emoji: '🎂',
    label: { or: 'ଜନ୍ମଦିନ ଶୁଭେଚ୍ଛା', hi: 'जन्मदिन शुभकामनाएँ', en: 'Happy Birthday' },
    topMantra: {
      or: '॥ ଶୁଭ ଜନ୍ମଦିନ • ଚିରଞ୍ଜୀବୀ ଭବ ॥',
      hi: '॥ शुभ जन्मदिन • आयुष्मान भव ॥',
      en: '|| SHUBH JANMADIN • BLESSED BIRTHDAY ||',
    },
    defaultHeadline: {
      or: 'ଶୁଭ ଜନ୍ମଦିନର ହାର୍ଦ୍ଦିକ ଶୁଭେଚ୍ଛା',
      hi: 'जन्मदिन की हार्दिक शुभकामनाएँ',
      en: 'Wishing You a Very Happy Birthday!',
    },
    defaultBlessing: {
      or: 'ଈଶ୍ୱରଙ୍କ ଅପାର କୃପାରୁ ଆପଣଙ୍କୁ ଉତ୍ତମ ସ୍ୱାସ୍ଥ୍ୟ, ଦୀର୍ଘାୟୁ, ଅପାର ସୁଖ ଓ ଉଜ୍ଜ୍ୱଳ ସଫଳତା ପ୍ରାପ୍ତ ହେଉ।',
      hi: 'ईश्वर की असीम कृपा से आपको उत्तम स्वास्थ्य, दीर्घायु, अपार खुशियाँ एवं जीवन में हर सफलता प्राप्त हो।',
      en: 'May divine blessings shower you with long life, vibrant health, boundless joy, and grand success ahead!',
    },
    defaultTheme: 'blush_rose_royal',
    // The app's own birthday tune (the recorded "Happy Birthday" was removed: its licence could not be proved).
    defaultTrackId: 'dj_orig_janmotsav',
    needsRecipient: true,
    includeDailyGitaDefault: true,
  },
  {
    id: 'wedding_invite',
    emoji: '💍',
    label: { or: 'ଶୁଭ ବିବାହ ନିମନ୍ତ୍ରଣ', hi: 'शाही विवाह निमंत्रण', en: 'Luxury Wedding Invite' },
    topMantra: {
      or: '॥ ଶ୍ରୀ ଗଣେଶାୟ ନମଃ • ଶୁଭ ବିବାହ ନିମନ୍ତ୍ରଣ ॥',
      hi: '॥ श्री गणेशाय नमः • शुभ विवाह निमंत्रण ॥',
      en: '|| SHREE GANESHAYA NAMAH • ROYAL WEDDING INVITATION ||',
    },
    defaultHeadline: {
      or: 'ଶୁଭ ବିବାହ ଉତ୍ସବ',
      hi: 'शुभ विवाह समारोह',
      en: 'Royal Wedding Ceremony',
    },
    defaultBlessing: {
      or: 'ଆପଣ ସପରିବାର ପଧାରି ନବଦମ୍ପତିଙ୍କୁ ଶୁଭାଶୀର୍ବାଦ ପ୍ରଦାନ କରିବାକୁ ସବିନୟ ଅନୁରୋଧ।',
      hi: 'आप सपरिवार पधारकर वर-वधू को अपना स्नेह एवं शुभाशीर्वाद प्रदान करने की कृपा करें।',
      en: 'We joyfully request the honour of your gracious presence to bless the union of our beloved children.',
    },
    defaultTheme: 'blush_rose_royal',
    defaultTrackId: 'wed_bollywood_groove',
    isInvitation: true,
    needsCouple: true,
    needsVenueTime: true,
    includeDailyGitaDefault: false,
  },
  {
    id: 'anniversary',
    emoji: '💕',
    label: { or: 'ବିବାହ ବାର୍ଷିକୀ', hi: 'विवाह वर्षगाँठ', en: 'Anniversary' },
    topMantra: {
      or: '॥ ସୌଭାଗ୍ୟବତୀ ଭବ • ଶୁଭ ବିବାହ ବାର୍ଷିକୀ ॥',
      hi: '॥ शुभ विवाह वर्षगाँठ • अखंड सौभाग्य ॥',
      en: '|| HAPPY WEDDING ANNIVERSARY • ETERNAL BOND ||',
    },
    defaultHeadline: {
      or: 'ଶୁଭ ବିବାହ ବାର୍ଷିକୀର ଶୁଭେଚ୍ଛା',
      hi: 'विवाह वर्षगाँठ की हार्दिक शुभकामनाएँ',
      en: 'Happy Wedding Anniversary!',
    },
    defaultBlessing: {
      or: 'ଆପଣ ଦୁହିଁଙ୍କ ପ୍ରେମ, ବିଶ୍ୱାସ ଓ ସାଥୀତ୍ୱ ଜୀବନସାରା ଏମିତି ଅତୁଟ ଓ ମଧୁର ରହୁ।',
      hi: 'आप दोनों का प्रेम, विश्वास और साथ जन्म-जन्मांतर तक यूँ ही मधुर व अटूट बना रहे।',
      en: 'May your sacred bond grow deeper with love, laughter, harmony, and divine blessings every passing year.',
    },
    defaultTheme: 'blush_rose_royal',
    defaultTrackId: 'rom_inspiration',
    needsCouple: true,
    includeDailyGitaDefault: false,
  },
  {
    id: 'festival',
    emoji: '🎉',
    label: { or: 'ପର୍ବପର୍ବାଣୀ ଓ ବ୍ରତ', hi: 'पर्व व त्योहार', en: 'Festival Wishes' },
    topMantra: {
      or: '॥ ଶ୍ରୀ ଗଣେଶାୟ ନମଃ • ପବିତ୍ର ପର୍ବ ଶୁଭେଚ୍ଛା ॥',
      hi: '॥ श्री गणेशाय नमः • पावन पर्व शुभकामनाएँ ॥',
      en: '|| OM SRI GANESHAYA NAMAH • SACRED FESTIVAL WISHES ||',
    },
    defaultHeadline: {
      or: 'ପବିତ୍ର ପର୍ବର ହାର୍ଦ୍ଦିକ ଶୁଭେଚ୍ଛା',
      hi: 'पावन पर्व की हार्दिक शुभकामनाएँ',
      en: 'Warm Sacred Festival Greetings!',
    },
    defaultBlessing: {
      or: 'ଈଶ୍ୱରଙ୍କ ଅପାର କୃପାରୁ ଆପଣ ଓ ଆପଣଙ୍କ ପରିବାରର ଜୀବନ ସୁଖ, ଶାନ୍ତି ଓ ସମୃଦ୍ଧିରେ ପରିପୂର୍ଣ୍ଣ ହେଉ।',
      hi: 'ईश्वर की असीम कृपा से आप एवं आपके परिवार का जीवन सुख, शांति, समृद्धि एवं आनंद से परिपूर्ण हो।',
      en: 'May divine grace illuminate your home with peace, health, devotion, and boundless prosperity.',
    },
    defaultTheme: 'sindoor_royal',
    defaultTrackId: 'bday_celebration',
    includeDailyGitaDefault: true,
  },
  {
    id: 'griha_pravesh',
    emoji: '🏠',
    label: { or: 'ଗୃହପ୍ରବେଶ / ଉଦ୍‌ଘାଟନ', hi: 'गृह प्रवेश / उद्घाटन', en: 'Griha Pravesh' },
    topMantra: {
      or: '॥ ଶ୍ରୀ ଗଣେଶାୟ ନମଃ • ଶୁଭ ଗୃହପ୍ରବେଶ ॥',
      hi: '॥ श्री गणेशाय नमः • शुभ गृह प्रवेश निमंत्रण ॥',
      en: '|| SHUBH GRIHA PRAVESH • HOUSEWARMING INVITE ||',
    },
    defaultHeadline: {
      or: 'ଶୁଭ ଗୃହପ୍ରବେଶ ନିମନ୍ତ୍ରଣ',
      hi: 'शुभ गृह प्रवेश एवं वास्तु पूजन',
      en: 'Auspicious Housewarming Invitation',
    },
    defaultBlessing: {
      or: 'ଆମର ନୂତନ ଗୃହପ୍ରବେଶ ଓ ସତ୍ୟନାରାୟଣ ପୂଜା ଅବସରରେ ସପରିବାର ଯୋଗଦେଇ ଶୁଭାଶୀର୍ବାଦ ଦିଅନ୍ତୁ।',
      hi: 'हमारे नव-गृह प्रवेश एवं शुभ पूजन समारोह में सपरिवार पधारकर स्नेह व आशीर्वाद प्रदान करें।',
      en: 'With gratitude to the Divine, we warmly invite you and your family to bless our new home.',
    },
    defaultTheme: 'palace_jharokha',
    defaultTrackId: 'dj_orig_deep_aarti',
    isInvitation: true,
    needsVenueTime: true,
    includeDailyGitaDefault: false,
  },
  {
    id: 'sanskar_invite',
    emoji: '👶',
    label: { or: 'ନାମକରଣ / ବ୍ରତଘର', hi: 'नामकरण / मुंडन / यज्ञोपवीत', en: 'Naming / Sanskar' },
    topMantra: {
      or: '॥ ଶୁଭ ସଂସ୍କାର • ଆଶୀର୍ବାଦ ସମାରୋହ ॥',
      hi: '॥ शुभ संस्कार • आशीर्वाद समारोह ॥',
      en: '|| SHUBH VEDIC SANSKAR • BLESSING CEREMONY ||',
    },
    defaultHeadline: {
      or: 'ଶୁଭ ନାମକରଣ ଓ ଅନ୍ନପ୍ରାଶନ',
      hi: 'शुभ नामकरण / अन्नप्राशन निमंत्रण',
      en: 'Sacred Naming & Blessing Ceremony',
    },
    defaultBlessing: {
      or: 'ଆମର ପ୍ରିୟ ଶିଶୁର ଶୁଭ ସଂସ୍କାର ଉତ୍ସବରେ ଯୋଗଦେଇ ଶୁଭାଶୀର୍ବାଦ ପ୍ରଦାନ କରନ୍ତୁ।',
      hi: 'हमारे प्रिय लाडले के शुभ संस्कार समारोह में पधारकर अपना स्नेह एवं आशीर्वाद प्रदान करें।',
      en: 'Please join us to celebrate and shower your warm blessings on our little bundle of joy.',
    },
    defaultTheme: 'blush_rose_royal',
    defaultTrackId: 'dj_orig_mangal_shehnai',
    isInvitation: true,
    needsRecipient: true,
    needsVenueTime: true,
    includeDailyGitaDefault: false,
  },
  {
    id: 'congrats',
    emoji: '🏆',
    label: { or: 'ଅଭିନନ୍ଦନ ଓ ସଫଳତା', hi: 'बधाई एवं सफलता', en: 'Congratulations' },
    topMantra: {
      or: '॥ ଶୁଭମ୍ ଭବତୁ • ହାର୍ଦ୍ଦିକ ଅଭିନନ୍ଦନ ॥',
      hi: '॥ शुभं भवतु • हार्दिक बधाई ॥',
      en: '|| HEARTIEST CONGRATULATIONS • NEW MILESTONE ||',
    },
    defaultHeadline: {
      or: 'ଅଶେଷ ଅଭିନନ୍ଦନ ଓ ଶୁଭକାମନା',
      hi: 'हार्दिक बधाई एवं उज्ज्वल भविष्य की शुभकामनाएँ',
      en: 'Heartiest Congratulations!',
    },
    defaultBlessing: {
      or: 'ଆପଣଙ୍କ ଏହି ଉଲ୍ଲେଖନୀୟ ସଫଳତା ପାଇଁ ଅଶେଷ ଅଭିନନ୍ଦନ। ଆଗାମୀ ଦିନରେ ଆହୁରି ଉଚ୍ଚ ଶିଖର ଛୁଅନ୍ତୁ।',
      hi: 'आपकी इस शानदार उपलब्धि पर ढेरों बधाई! ईश्वर करे आप जीवन में नई ऊँचाइयाँ प्राप्त करें।',
      en: 'So proud of your wonderful achievement! Wishing you even greater milestones and prosperity ahead.',
    },
    defaultTheme: 'temple_emerald',
    defaultTrackId: 'bday_city_sunshine',
    needsRecipient: true,
    includeDailyGitaDefault: false,
  },
  {
    id: 'shraddhanjali',
    emoji: '🙏',
    label: { or: 'ଭାବପୂର୍ଣ୍ଣ ଶ୍ରଦ୍ଧାଞ୍ଜଳି', hi: 'भावपूर्ण श्रद्धांजलि', en: 'Shraddhanjali' },
    topMantra: {
      or: '॥ ॐ ଶାନ୍ତିଃ ଶାନ୍ତିଃ ଶାନ୍ତିଃ • ବିନମ୍ର ଶ୍ରଦ୍ଧାଞ୍ଜଳି ॥',
      hi: '॥ ॐ शांतिः शांतिः शांतिः • विनम्र श्रद्धांजलि ॥',
      en: '|| OM SHANTI • HEARTFELT TRIBUTE ||',
    },
    defaultHeadline: {
      or: 'ଭାବପୂର୍ଣ୍ଣ ଶ୍ରଦ୍ଧାଞ୍ଜଳି ଓ ପୁଣ୍ୟସ୍ମରଣ',
      hi: 'भावपूर्ण श्रद्धांजलि एवं पुण्य स्मरण',
      en: 'In Loving Memory • Heartfelt Tribute',
    },
    defaultBlessing: {
      or: 'ପରମପିତା ପରମେଶ୍ୱର ଦିବଙ୍ଗତ ପବିତ୍ର ଆତ୍ମାଙ୍କୁ ସଦ୍‌ଗତି ଓ ନିଜ ଶ୍ରୀଚରଣରେ ସ୍ଥାନ ପ୍ରଦାନ କରନ୍ତୁ। ॐ ଶାନ୍ତିଃ।',
      hi: 'परमपिता परमेश्वर दिवंगत पुण्यात्मा को शांति एवं अपने श्रीचरणों में स्थान प्रदान करें। ॐ शांतिः।',
      en: 'May the Almighty grant eternal peace and moksha to the departed noble soul. Om Shanti.',
    },
    defaultTheme: 'cosmic_gold',
    defaultTrackId: 'pce_nostalgic_piano',
    needsRecipient: true,
    includeDailyGitaDefault: true,
  },
];

export const FESTIVAL_QUICK_PRESETS: readonly { id: string; label: TrilingualString }[] = [
  { id: 'ekadashi', label: { or: 'ପବିତ୍ର ଏକାଦଶୀ ବ୍ରତ ଶୁଭେଚ୍ଛା', hi: 'पावन एकादशी की हार्दिक शुभकामनाएँ', en: 'Happy Sacred Ekadashi' } },
  { id: 'sankranti', label: { or: 'ପବିତ୍ର ସଂକ୍ରାନ୍ତି ଶୁଭେଚ୍ଛା', hi: 'पावन संक्रांति की हार्दिक शुभकामनाएँ', en: 'Happy Sacred Sankranti' } },
  { id: 'shivaratri', label: { or: 'ମହାଶିବରାତ୍ରିର ହାର୍ଦ୍ଦିକ ଶୁଭେଚ୍ଛା', hi: 'महाशिवरात्रि की हार्दिक शुभकामनाएँ', en: 'Happy Maha Shivaratri' } },
  { id: 'holi', label: { or: 'ଦୋଳ ପୂର୍ଣ୍ଣିମା ଓ ହୋଲି ଶୁଭେଚ୍ଛା', hi: 'रंगोत्सव होली की हार्दिक शुभकामनाएँ', en: 'Happy Colorful Holi' } },
  { id: 'ram_navami', label: { or: 'ଶ୍ରୀରାମ ନବମୀର ଶୁଭେଚ୍ଛା', hi: 'श्रीराम नवमी की हार्दिक शुभकामनाएँ', en: 'Happy Sri Ram Navami' } },
  { id: 'ratha_yatra', label: { or: 'ପବିତ୍ର ରଥଯାତ୍ରାର ଶୁଭେଚ୍ଛା', hi: 'पावन श्री जगन्नाथ रथयात्रा की शुभकामनाएँ', en: 'Happy Sacred Rath Yatra' } },
  { id: 'rakhi', label: { or: 'ରକ୍ଷାବନ୍ଧନର ହାର୍ଦ୍ଦିକ ଶୁଭେଚ୍ଛା', hi: 'रक्षाबंधन की हार्दिक शुभकामनाएँ', en: 'Happy Raksha Bandhan' } },
  { id: 'janmashtami', label: { or: 'ଶ୍ରୀକୃଷ୍ଣ ଜନ୍ମାଷ୍ଟମୀ ଶୁଭେଚ୍ଛା', hi: 'श्रीकृष्ण जन्माष्टमी की शुभकामनाएँ', en: 'Happy Krishna Janmashtami' } },
  { id: 'ganesh', label: { or: 'ଗଣେଶ ଚତୁର୍ଥୀର ଶୁଭେଚ୍ଛା', hi: 'श्री गणेश चतुर्थी की हार्दिक शुभकामनाएँ', en: 'Happy Ganesh Chaturthi' } },
  { id: 'dussehra', label: { or: 'ଦୁର୍ଗାପୂଜା ଓ ବିଜୟାଦଶମୀ ଶୁଭେଚ୍ଛା', hi: 'नवरात्रि एवं विजयादशमी की शुभकामनाएँ', en: 'Happy Navratri & Dussehra' } },
  { id: 'diwali', label: { or: 'ଶୁଭ ଦୀପାବଳିର ହାର୍ଦ୍ଦିକ ଶୁଭେଚ୍ଛା', hi: 'शुभ दीपावली की हार्दिक शुभकामनाएँ', en: 'Happy Deepavali' } },
  { id: 'new_year', label: { or: 'ନବବର୍ଷର ହାର୍ଦ୍ଦିକ ଅଭିନନ୍ଦନ', hi: 'नववर्ष की हार्दिक शुभकामनाएँ', en: 'Happy Prosperous New Year' } },
];

export function getWishOccasionMeta(id: WishOccasionId): WishOccasionMeta {
  return ROYAL_WISH_OCCASIONS.find((o) => o.id === id) || ROYAL_WISH_OCCASIONS[0];
}

export function getOfficialAppBrandName(language: LangCode, _stateEn?: string): string {
  return language === 'or'
    ? 'ଦିବ୍ୟଜ୍ୟୋତି ବୈଦିକ ପଞ୍ଚାଙ୍ଗ'
    : language === 'hi'
    ? 'दिव्यज्योति वैदिक पंचांग'
    : 'DivyaJyoti Vedic Panchang';
}
