// ============================================================================
//  First-time app tour (coach marks)
//  A few short steps that point at the real controls: city, date, Panchang
//  sections, the bottom tabs and Settings. Shown once after first launch (or once
//  for people updating from an older version), skippable, replayable from Settings.
// ============================================================================

type Tri = { or: string; hi: string; en: string };

export const APP_TOUR_DONE_KEY = 'divyajyoti_app_tour_done_v1';
/** Fired (on window) by "Replay app tour" in Settings. */
export const START_APP_TOUR_EVENT = 'divyajyoti:start-app-tour';

export interface TourStep {
  id: string;
  /** CSS selector of the control to spotlight; null = a centred card. Steps whose control is not on screen are skipped. */
  target: string | null;
  title: Tri;
  body: Tri;
}

export const APP_TOUR_STEPS: readonly TourStep[] = [
  {
    id: 'welcome',
    target: null,
    title: { or: 'ଦିବ୍ୟଜ୍ୟୋତିକୁ ସ୍ୱାଗତ', hi: 'दिव्यज्योति में स्वागत है', en: 'Welcome to DivyaJyoti' },
    body: {
      or: 'ଆସନ୍ତୁ ୩୦ ସେକେଣ୍ଡରେ ଦେଖିବା ଆପ୍‌ରେ କ’ଣ କେଉଁଠି ଅଛି।',
      hi: 'आइए 30 सेकंड में देखें कि ऐप में क्या कहाँ है।',
      en: "Let's take 30 seconds to see where everything is.",
    },
  },
  {
    id: 'city',
    target: '[data-testid="header-location-btn"]',
    title: { or: 'ଆପଣଙ୍କ ସହର', hi: 'आपका शहर', en: 'Your city' },
    body: {
      or: 'ସୂର୍ଯ୍ୟୋଦୟ, ତିଥି ଓ ମୁହୂର୍ତ୍ତ ଏହି ସ୍ଥାନ ଅନୁସାରେ ଗଣନା ହୁଏ। ଏଠାରେ ଦବାଇ ସହର ବଦଳାନ୍ତୁ ବା GPS ରୁ ନିଜ ସ୍ଥାନ ନିଅନ୍ତୁ।',
      hi: 'सूर्योदय, तिथि और मुहूर्त इसी जगह के हिसाब से बनते हैं। यहाँ दबाकर शहर बदलें या GPS से अपनी जगह लें।',
      en: 'Sunrise, tithi and muhurta are worked out for this place. Tap to change the city or use GPS.',
    },
  },
  {
    id: 'date',
    target: '[data-testid="panjika-top-controls"]',
    title: { or: 'ତାରିଖ ବଦଳାନ୍ତୁ', hi: 'तारीख़ बदलें', en: 'Change the date' },
    body: {
      or: '‹ › ରେ ପୂର୍ବ / ପର ଦିନ ଦେଖନ୍ତୁ, କିମ୍ବା ତାରିଖ ଉପରେ ଦବାଇ ଯେକୌଣସି ଦିନ ବାଛନ୍ତୁ।',
      hi: '‹ › से पिछला / अगला दिन देखें, या तारीख़ पर दबाकर कोई भी दिन चुनें।',
      en: 'Use ‹ › for the previous / next day, or tap the date to pick any day.',
    },
  },
  {
    id: 'sections',
    target: '[data-testid="panjika-mobile-hub-tabs"]',
    title: { or: 'ପାଞ୍ଜିର ଭାଗ', hi: 'पंचांग के हिस्से', en: 'Panchang sections' },
    body: {
      or: 'ଆଜି, ମୁହୂର୍ତ୍ତ, ରାଶିଫଳ, 3D ଆକାଶ ଓ ପର୍ବ-ବ୍ରତ — ଏଠାରୁ ବାଛନ୍ତୁ। ପଟିକୁ ଘୁଞ୍ଚାଇ ଅଧିକ ଦେଖନ୍ତୁ।',
      hi: 'आज, मुहूर्त, राशिफल, 3D आकाश और पर्व-व्रत — यहाँ से चुनें। पट्टी को खिसकाकर और देखें।',
      en: 'Today, Muhurat, Rashifal, 3D Sky and Festivals — pick one here. Slide the row to see more.',
    },
  },
  {
    id: 'calendar',
    target: '[data-tour="nav-calendar"]',
    title: { or: 'କ୍ୟାଲେଣ୍ଡର', hi: 'कैलेंडर', en: 'Calendar' },
    body: {
      or: 'ପୂରା ମାସର କ୍ୟାଲେଣ୍ଡର — ପର୍ବ, ବ୍ରତ, ଏକାଦଶୀ ଓ ଛୁଟି।',
      hi: 'पूरे महीने का कैलेंडर — त्योहार, व्रत, एकादशी और छुट्टियाँ।',
      en: 'The whole month — festivals, vrats, Ekadashi and holidays.',
    },
  },
  {
    id: 'kundali',
    target: '[data-tour="nav-jataka"]',
    title: { or: 'କୁଣ୍ଡଳୀ', hi: 'कुंडली', en: 'Kundali' },
    body: {
      or: 'ଜନ୍ମ ତାରିଖ, ସମୟ ଓ ସ୍ଥାନରୁ ନିଜ ଜନ୍ମ-କୁଣ୍ଡଳୀ ତିଆରି କରନ୍ତୁ।',
      hi: 'जन्म की तारीख़, समय और जगह से अपनी जन्म-कुंडली बनाएँ।',
      en: 'Make your birth chart from your date, time and place of birth.',
    },
  },
  {
    id: 'milan',
    target: '[data-tour="nav-milan"]',
    title: { or: 'ମିଳନ', hi: 'मिलान', en: 'Milan' },
    body: {
      or: 'ବିବାହ ପାଇଁ ବର-କନ୍ୟାଙ୍କ ଗୁଣ ମିଳନ।',
      hi: 'विवाह के लिए वर-वधू का गुण मिलान।',
      en: 'Guna matching for marriage.',
    },
  },
  {
    id: 'more',
    target: '[data-tour="nav-more"]',
    title: { or: 'ସେବା ମେନୁ', hi: 'सेवा मेनू', en: 'Services menu' },
    body: {
      or: 'ଜପ ମାଳା, ଧ୍ୟାନ, ଶୁଭ ପ୍ଲାନର୍, ହସ୍ତରେଖା ଓ 3D ବ୍ରହ୍ମାଣ୍ଡ ଏଠାରେ।',
      hi: 'जप माला, ध्यान, शुभ प्लानर, हस्तरेखा और 3D ब्रह्मांड यहाँ हैं।',
      en: 'Japa Mala, Meditation, Shubh Planner, Palm Reading and Cosmos 3D are here.',
    },
  },
  {
    id: 'settings',
    target: '[data-testid="header-settings-btn"]',
    title: { or: 'ସେଟିଂସ୍', hi: 'सेटिंग्स', en: 'Settings' },
    body: {
      or: 'ଭାଷା, ରଙ୍ଗ, ଅକ୍ଷର ଆକାର ଓ 3D ଗୁଣବତ୍ତା ଏଠାରେ ବଦଳାନ୍ତୁ। ଏହି ଟୁର୍ ମଧ୍ୟ ଏଠାରୁ ପୁଣି ଦେଖିପାରିବେ।',
      hi: 'भाषा, रंग, अक्षरों का आकार और 3D गुणवत्ता यहाँ बदलें। यह टूर भी यहीं से दोबारा देख सकते हैं।',
      en: 'Change language, colours, text size and 3D quality here. You can replay this tour from here too.',
    },
  },
];

function getStore(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  } catch {
    /* storage blocked */
  }
  return null;
}

export function isAppTourDone(): boolean {
  try {
    return getStore()?.getItem(APP_TOUR_DONE_KEY) === '1';
  } catch {
    return true;
  }
}

export function markAppTourDone(): void {
  try {
    getStore()?.setItem(APP_TOUR_DONE_KEY, '1');
  } catch {
    /* ignore */
  }
}

/** Asks the app to (re)start the tour — used by Settings. */
export function requestAppTour(): void {
  try {
    if (typeof window !== 'undefined') window.dispatchEvent(new Event(START_APP_TOUR_EVENT));
  } catch {
    /* ignore */
  }
}

export interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Where to put the explanation card for a spotlight: below the control when it
 * fits, otherwise above it; always inside the screen with a 12px margin.
 */
export function placeTourCard(
  target: Box | null,
  card: { width: number; height: number },
  view: { width: number; height: number },
  gap = 14
): { left: number; top: number; side: 'below' | 'above' | 'center' } {
  const margin = 12;
  const clampX = (x: number) => Math.max(margin, Math.min(view.width - card.width - margin, x));
  const clampY = (y: number) => Math.max(margin, Math.min(view.height - card.height - margin, y));
  if (!target) {
    return { left: clampX((view.width - card.width) / 2), top: clampY((view.height - card.height) / 2), side: 'center' };
  }
  const left = clampX(target.left + target.width / 2 - card.width / 2);
  const below = target.top + target.height + gap;
  if (below + card.height <= view.height - margin) return { left, top: below, side: 'below' };
  const above = target.top - gap - card.height;
  if (above >= margin) return { left, top: above, side: 'above' };
  return { left, top: clampY(below), side: 'below' };
}
